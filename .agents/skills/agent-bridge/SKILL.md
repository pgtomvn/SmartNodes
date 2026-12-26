---
name: agent-bridge
description: Use when Claude Code, Codex and Antigravity need to call each other, hand work over or get a second opinion, or when setting up MCP between them. Triggers - "hỏi Codex", "giao cho Antigravity", "nhờ agent khác", "kết nối MCP", `codex mcp-server`, "ask_agent", job_id, "Credit balance is too low".
---

# Agent bridge

Ba agent gọi nhau qua một MCP server nhỏ, `scripts/bridge.mjs`. Nó chạy CLI của agent kia ở chế độ không tương tác rồi trả câu trả lời về.

**`codex mcp-server` không còn tồn tại.** OpenAI đã gỡ lệnh này ([thông báo](https://learn.chatgpt.com/docs/mcp-server)), dù nhiều bài viết và cả kiến thức sẵn có của các model vẫn khuyên dùng. Muốn gọi Codex thì dùng bridge.

## Gọi agent khác

| Cần | Dùng |
|---|---|
| Xem agent nào gọi được | tool `list_agents` |
| Giao việc hoặc hỏi | tool `ask_agent` với `agent`, `prompt`, `mode` |
| Việc chạy lâu, nhận về `job_id` | tool `get_result` |
| Không có tool MCP | `node .agents/skills/agent-bridge/scripts/bridge.mjs ask codex "..."` |

`mode` mặc định là `read`. Chỉ dùng `write` khi người dùng đã giao việc sửa file, và mỗi lúc chỉ một agent được sửa cùng một file.

## Viết prompt giao việc

Agent kia không thấy cuộc trò chuyện của bạn. Prompt gồm bốn dòng, theo thứ tự:

```
Việc: Rà soát logic kéo thả, tìm trường hợp lệnh đã xoá vẫn chạy.
Đọc: js/blockSystem.js, js/codeScene.js
Trả về: danh sách lỗi, mỗi lỗi có file:dòng và cách tái hiện.
Xong khi: mỗi lỗi đều chỉ ra được dòng code gây ra nó.
```

Nội dung dài thì ghi ra file trong dự án rồi gửi đường dẫn. Câu trả lời nhận về là ý kiến, không phải bằng chứng: kiểm tra lại với code hoặc `git diff` trước khi báo người dùng là xong.

## Cài đặt

Cấu hình đã có sẵn trong repo. Mỗi công cụ chỉ cần bạn đồng ý một lần:

| Công cụ | File | Việc cần làm |
|---|---|---|
| Claude Code | `.mcp.json` | Mở phiên mới trong thư mục dự án, chấp nhận hai server |
| Antigravity | `.agents/mcp_config.json` | Trust workspace, rồi dùng `/mcp` để xem trạng thái |
| Codex | `.codex/config.toml` | Trust thư mục dự án |

Kiểm tra: `node .agents/skills/agent-bridge/scripts/bridge.mjs doctor --live`

## Khi gặp lỗi

| Thấy | Nguyên nhân và cách xử lý |
|---|---|
| `Credit balance is too low` | Claude CLI đang đăng nhập bằng tài khoản tính theo credit API. Người dùng chạy `claude` rồi `/login` để đổi tài khoản hoặc nạp credit. |
| Codex không thấy tool `ask_agent` | Thư mục dự án chưa được trust nên `.codex/config.toml` chưa được đọc. Trong lúc chờ, dùng lệnh `node ... ask`. |
| Antigravity báo thiếu quyền `mcp`, Codex báo `MCP tool call requires approval` | `agy -p` và `codex exec` không hỏi quyền được nên tự từ chối. Mở công cụ ở chế độ tương tác rồi chấp nhận khi được hỏi, hoặc dùng lệnh `node ... ask`. |
| Không tìm thấy agent | Đặt biến `CODEX_BIN`, `AGY_BIN` hoặc `CLAUDE_BIN` trỏ tới file chạy. |
| "đang được agent khác gọi" | Lớp chặn gọi vòng tròn. Tự làm phần việc đó và trả kết quả. |
| `Không có job-N` | MCP server đã khởi động lại nên job mất. Gửi lại yêu cầu. |
