#!/usr/bin/env node
// agent-bridge: Claude Code, Codex và Antigravity gọi lẫn nhau. Node 18+, không cần cài gói.
//
//   node bridge.mjs                               MCP server (stdio), dùng trong file cấu hình MCP
//   node bridge.mjs doctor [--live]               kiểm tra từng agent; --live gửi thử một câu
//   node bridge.mjs ask <agent> [--write] "..."   gọi trực tiếp từ terminal
//
// Vì sao bọc CLI thay vì nối thẳng: `codex mcp-server` đã bị OpenAI gỡ bỏ, Antigravity không có
// chế độ MCP server, còn `claude mcp serve` chỉ chia sẻ công cụ đọc/sửa file chứ không trả lời câu hỏi.
import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { delimiter, dirname, join, relative, resolve, isAbsolute } from "node:path";
import { fileURLToPath } from "node:url";
import { createInterface } from "node:readline";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../../../..");
const WIN = process.platform === "win32";
const DEPTH = Number(process.env.AGENT_BRIDGE_DEPTH || 0);
const HARD_LIMIT_MS = 30 * 60_000;
const MAX_REPLY = 20_000;
const MAX_PROMPT = 20_000;

/* ---------- tìm chương trình ---------- */
function onPath(...names) {
  for (const dir of (process.env.PATH || process.env.Path || "").split(delimiter)) {
    for (const n of names) {
      const p = dir && join(dir, n);
      if (p && existsSync(p)) return p;
    }
  }
  return null;
}
// Gói npm trên Windows chỉ để lại file .cmd; chạy .cmd phải qua shell nên dễ dính lỗi dấu nháy.
// Vì vậy lấy thẳng file thật nằm cạnh nó.
function behindNpmShim(shim, inner) {
  const s = onPath(shim);
  const p = s && join(dirname(s), "node_modules", inner);
  return p && existsSync(p) ? p : null;
}
const exe = (n) => (WIN ? `${n}.exe` : n);

const AGENTS = {
  codex: {
    find: () =>
      process.env.CODEX_BIN ||
      onPath(exe("codex")) ||
      behindNpmShim("codex.cmd", "@openai/codex/bin/codex.js") ||
      [join(homedir(), ".codex/plugins/.plugin-appserver", exe("codex"))].find(existsSync) || null,
    args: (write) => ["exec", "-s", write ? "workspace-write" : "read-only", "-"],
    stdin: true,
  },
  antigravity: {
    find: () => process.env.AGY_BIN || onPath(exe("agy")),
    args: (write, prompt) => ["--mode", write ? "accept-edits" : "plan", "-p", prompt],
    stdin: false,
  },
  claude: {
    find: () =>
      process.env.CLAUDE_BIN ||
      onPath(exe("claude")) ||
      behindNpmShim("claude.cmd", "@anthropic-ai/claude-code/bin/claude.exe"),
    args: (write) => ["-p", "--permission-mode", write ? "acceptEdits" : "plan"],
    stdin: true,
  },
};
const launch = (bin, args) => (bin.endsWith(".js") ? [process.execPath, [bin, ...args]] : [bin, args]);

/* ---------- chạy tác vụ ---------- */
const jobs = new Map();
let nextJob = 1;

function resolveCwd(cwd) {
  const dir = resolve(ROOT, cwd || ".");
  const rel = relative(ROOT, dir);
  if (rel.startsWith("..") || isAbsolute(rel)) throw new Error(`cwd phải nằm trong ${ROOT}`);
  if (!existsSync(dir)) throw new Error(`Không có thư mục ${dir}`);
  return dir;
}

function stopTree(child) {
  if (child.exitCode !== null || !child.pid) return;
  if (WIN) spawnSync("taskkill", ["/T", "/F", "/PID", String(child.pid)], { stdio: "ignore" });
  else child.kill("SIGTERM");
}

function startJob({ agent, prompt, mode = "read", cwd }) {
  const spec = AGENTS[agent];
  if (!spec) throw new Error(`Agent không hợp lệ: ${agent}. Chọn: ${Object.keys(AGENTS).join(", ")}`);
  if (!prompt?.trim()) throw new Error("Thiếu prompt.");
  if (prompt.length > MAX_PROMPT) throw new Error(`Prompt dài hơn ${MAX_PROMPT} ký tự. Ghi nội dung ra file rồi gửi đường dẫn.`);
  if (!["read", "write"].includes(mode)) throw new Error('mode phải là "read" hoặc "write".');
  if (DEPTH >= 1) throw new Error("Bạn đang được agent khác gọi, nên không được gọi tiếp agent thứ ba. Hãy tự làm và trả kết quả.");
  const bin = spec.find();
  if (!bin) throw new Error(`Không tìm thấy ${agent} trên máy. Chạy: node bridge.mjs doctor`);

  const write = mode === "write";
  const text =
    `${prompt.trim()}\n\n---\n[agent-bridge] Yêu cầu này do một agent khác gửi. ` +
    (write ? "Chỉ sửa những file được nêu ở trên; không commit, không push. " : "Chỉ đọc, không sửa file. ") +
    "Không gọi ask_agent. Kết thúc bằng câu trả lời đầy đủ dạng văn bản.";
  const [cmd, args] = launch(bin, spec.args(write, text));
  const child = spawn(cmd, args, {
    cwd: resolveCwd(cwd),
    env: { ...process.env, AGENT_BRIDGE_DEPTH: String(DEPTH + 1) },
    stdio: [spec.stdin ? "pipe" : "ignore", "pipe", "pipe"],
    windowsHide: true,
  });
  const job = { id: `job-${nextJob++}`, agent, mode, status: "running", out: "", err: "", started: Date.now(), child };
  child.stdout.setEncoding("utf8").on("data", (d) => (job.out += d));
  child.stderr.setEncoding("utf8").on("data", (d) => (job.err += d));
  if (spec.stdin) { child.stdin.on("error", () => {}); child.stdin.end(text); }
  const limit = setTimeout(() => { job.timedOut = true; stopTree(child); }, HARD_LIMIT_MS);
  job.done = new Promise((res) => {
    const finish = (status, note) => {
      if (job.status !== "running") return;
      clearTimeout(limit);
      job.status = status; job.note = note; job.seconds = Math.round((Date.now() - job.started) / 1000);
      res();
    };
    child.on("error", (e) => finish("failed", e.message));
    child.on("close", (code) =>
      finish(code === 0 && job.out.trim() ? "done" : "failed",
        job.timedOut ? "quá 30 phút nên đã dừng" : code === 0 ? "agent không trả lời gì" : `mã thoát ${code}`));
  });
  jobs.set(job.id, job);
  return job;
}

async function waitFor(job, seconds) {
  let timer;
  await Promise.race([job.done, new Promise((r) => (timer = setTimeout(r, seconds * 1000)))]);
  clearTimeout(timer);
}

function describe(job) {
  if (job.status === "running")
    return { text: `${job.id} (${job.agent}) vẫn đang chạy sau ${Math.round((Date.now() - job.started) / 1000)}s. Gọi get_result với job_id "${job.id}" để lấy kết quả.` };
  if (job.status === "failed") {
    const tail = (job.err.trim() || job.out.trim()).slice(-1500);
    return { isError: true, text: `${job.agent} thất bại (${job.note}).\n${tail}` };
  }
  let body = job.out.trim();
  if (body.length > MAX_REPLY) {
    const file = join(mkdtempSync(join(tmpdir(), "agent-bridge-")), `${job.id}.txt`);
    writeFileSync(file, body);
    body = `${body.slice(0, MAX_REPLY)}\n\n[Đã cắt bớt. Bản đầy đủ: ${file}]`;
  }
  return { text: `[${job.agent}, ${job.mode}, ${job.seconds}s]\n${body}` };
}

function version(bin) {
  const [cmd, args] = launch(bin, ["--version"]);
  const r = spawnSync(cmd, args, { encoding: "utf8", timeout: 15_000, windowsHide: true });
  return (r.stdout || r.stderr || "").trim().split("\n")[0] || "không đọc được phiên bản";
}
const listAgents = () =>
  Object.entries(AGENTS).map(([name, a]) => { const bin = a.find(); return { name, installed: !!bin, version: bin ? version(bin) : null, path: bin }; });

/* ---------- MCP ---------- */
const TOOLS = [
  { name: "list_agents", description: "Liệt kê agent (codex, antigravity, claude) gọi được trên máy này và phiên bản.",
    inputSchema: { type: "object", properties: {} } },
  { name: "ask_agent",
    description: "Gửi một yêu cầu cho agent khác và nhận câu trả lời. Agent đó không thấy cuộc trò chuyện này, nên prompt phải nêu đủ đường dẫn file và tiêu chí xong. Tác vụ lâu trả về job_id để lấy bằng get_result.",
    inputSchema: { type: "object", required: ["agent", "prompt"], properties: {
      agent: { type: "string", enum: Object.keys(AGENTS) },
      prompt: { type: "string", description: `Tối đa ${MAX_PROMPT} ký tự; nội dung dài thì gửi đường dẫn file.` },
      mode: { type: "string", enum: ["read", "write"], description: "read (mặc định): chỉ đọc. write: được sửa file trong dự án." },
      cwd: { type: "string", description: "Thư mục con trong dự án, tính từ gốc." },
      wait_seconds: { type: "number", description: "Chờ tối đa bao lâu trước khi trả job_id (mặc định 45, tối đa 170)." } } } },
  { name: "get_result", description: "Lấy kết quả của một job từ ask_agent.",
    inputSchema: { type: "object", required: ["job_id"], properties: { job_id: { type: "string" }, wait_seconds: { type: "number" } } } },
];
const seconds = (v) => Math.min(170, Math.max(1, Number(v) || 45));

async function callTool(name, a = {}) {
  if (name === "list_agents") return { text: JSON.stringify(listAgents(), null, 1) };
  let job;
  if (name === "ask_agent") job = startJob(a);
  else if (name === "get_result") { job = jobs.get(a.job_id); if (!job) throw new Error(`Không có ${a.job_id}. Job mất khi MCP server khởi động lại.`); }
  else throw new Error(`Không có tool ${name}`);
  await waitFor(job, seconds(a.wait_seconds));
  return describe(job);
}

function serve() {
  const send = (m) => process.stdout.write(JSON.stringify({ jsonrpc: "2.0", ...m }) + "\n");
  const rl = createInterface({ input: process.stdin });
  rl.on("line", async (line) => {
    if (!line.trim()) return;
    let msg;
    try { msg = JSON.parse(line); } catch { return send({ id: null, error: { code: -32700, message: "Parse error" } }); }
    const { id, method, params } = msg;
    if (id === undefined || !method) return; // notification, hoặc phản hồi của client
    if (method === "initialize")
      return send({ id, result: { protocolVersion: params?.protocolVersion || "2025-06-18", capabilities: { tools: {} }, serverInfo: { name: "agent-bridge", version: "1.0.0" } } });
    if (method === "ping") return send({ id, result: {} });
    if (method === "tools/list") return send({ id, result: { tools: TOOLS } });
    if (method === "tools/call") {
      let r;
      try { r = await callTool(params?.name, params?.arguments); } catch (e) { r = { isError: true, text: e.message }; }
      return send({ id, result: { content: [{ type: "text", text: r.text }], isError: !!r.isError } });
    }
    send({ id, error: { code: -32601, message: `Method not found: ${method}` } });
  });
  const quit = () => { for (const j of jobs.values()) if (j.status === "running") stopTree(j.child); process.exit(0); };
  rl.on("close", quit); process.on("SIGINT", quit); process.on("SIGTERM", quit);
}

/* ---------- dòng lệnh ---------- */
const [cmd, ...rest] = process.argv.slice(2);
if (!cmd) serve();
else if (cmd === "doctor") {
  const found = listAgents();
  for (const a of found) console.log(`${a.installed ? "OK   " : "THIẾU"} ${a.name.padEnd(12)} ${a.version || ""}  ${a.path || ""}`);
  if (rest.includes("--live")) {
    const live = found.filter((a) => a.installed).map((a) => startJob({ agent: a.name, prompt: "Trả lời đúng một từ: PONG" }));
    await Promise.all(live.map((j) => waitFor(j, 90)));
    for (const j of live) {
      const ok = j.status === "done" && /PONG/i.test(j.out);
      console.log(`${ok ? "TRẢ LỜI" : "LỖI    "} ${j.agent.padEnd(12)} ${ok ? `${j.seconds}s` : describe(j).text.replace(/\s+/g, " ").slice(0, 200)}`);
      if (j.status === "running") stopTree(j.child);
    }
  }
  process.exit(0);
} else if (cmd === "ask") {
  const write = rest.includes("--write");
  const [agent, ...words] = rest.filter((x) => x !== "--write");
  try {
    const job = startJob({ agent, prompt: words.join(" "), mode: write ? "write" : "read" });
    await job.done;
    const r = describe(job);
    console.log(r.text);
    process.exit(r.isError ? 1 : 0);
  } catch (e) { console.error(e.message); process.exit(1); }
} else { console.error("Dùng: bridge.mjs [doctor [--live] | ask <agent> [--write] \"...\"]"); process.exit(1); }
