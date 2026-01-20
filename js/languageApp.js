// js/languageApp.js
import { LANG_DATA } from "./langData.js";

const STORAGE_KEY = "engstudio_lang_state_v2";

function todayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
}
function clamp(n,a,b){ return Math.max(a, Math.min(b,n)); }
function norm(s){
  return (s || "")
    .toLowerCase()
    .replace(/[^\w\s']/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}
function similarity(a,b){
  const A = new Set(norm(a).split(" ").filter(Boolean));
  const B = new Set(norm(b).split(" ").filter(Boolean));
  if (!A.size || !B.size) return 0;
  let inter = 0;
  A.forEach(w => { if (B.has(w)) inter++; });
  return inter / Math.max(A.size, B.size);
}
function hashFromString(s){
  let h = 2166136261;
  for (let i=0;i<s.length;i++){
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function loadState(){
  try{
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) throw 0;
    return JSON.parse(raw);
  }catch{
    return {
      xp: 0,
      level: 1,
      streak: 0,
      lastDay: null,
      daily: { day: null, vocabDone: 0, listenDone: 0, speakDone: 0, bonusClaimed: false },
      storyNode: LANG_DATA.story.start
    };
  }
}
function saveState(s){
  localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
}
function rankFromLevel(level){
  if (level >= 12) return "COMMANDER";
  if (level >= 8) return "OFFICER";
  if (level >= 4) return "SPECIALIST";
  return "CADET";
}
function xpToNext(level){
  return 120 + (level-1)*60;
}

/* ===== UI refs ===== */
const el = {
  badge: document.getElementById("badge-level"),
  sub: document.getElementById("ps-sub"),
  xp: document.getElementById("stat-xp"),
  streak: document.getElementById("stat-streak"),
  rank: document.getElementById("stat-rank"),
  fs: document.getElementById("btn-fullscreen"),

  dailyDesc: document.getElementById("daily-desc"),
  dailyBonus: document.getElementById("daily-bonus"),
  log: document.getElementById("ui-log"),

  overlay: document.getElementById("module-overlay"),
  close: document.getElementById("btn-close-module"),
  body: document.getElementById("module-body"),
  modTitle: document.getElementById("mod-title"),
  modSub: document.getElementById("mod-sub"),
  tts: document.getElementById("btn-tts"),
  skip: document.getElementById("btn-skip"),

  kdPhrase: document.getElementById("kd-phrase"),
  kdGrammar: document.getElementById("kd-grammar"),
  kdPron: document.getElementById("kd-pron"),

  kdPhraseSay: document.getElementById("kd-phrase-say"),
  kdGrammarSay: document.getElementById("kd-grammar-say"),
  kdPronSay: document.getElementById("kd-pron-say"),

  kdPhraseCopy: document.getElementById("kd-phrase-copy"),
  kdGrammarCopy: document.getElementById("kd-grammar-copy"),
  kdPronCopy: document.getElementById("kd-pron-copy"),
};

let state = loadState();
let currentMode = null;

/* ===== BGM DUCKING ===== */
const BGM = {
  el: null,
  baseVol: 0.75,
  stack: [],
  raf: 0
};

function bgmBind(audioEl){
  if (!audioEl) return;
  BGM.el = audioEl;
  if (typeof audioEl.volume === "number") BGM.baseVol = audioEl.volume;
}

function bgmFind(){
  if (BGM.el) return BGM.el;
  if (window.__ENGSTUDIO_BGM__) bgmBind(window.__ENGSTUDIO_BGM__);
  return BGM.el;
}

function bgmFadeTo(target, ms = 140){
  const a = bgmFind();
  if (!a) return;

  cancelAnimationFrame(BGM.raf);
  const start = (typeof a.volume === "number") ? a.volume : BGM.baseVol;
  const end = clamp(target, 0, 1);
  const t0 = performance.now();

  const step = (t) => {
    const k = Math.min(1, (t - t0) / ms);
    a.volume = start + (end - start) * k;
    if (k < 1) BGM.raf = requestAnimationFrame(step);
  };
  BGM.raf = requestAnimationFrame(step);
}

// mode: "tts" | "mic"
function bgmDuckOn(mode="tts"){
  const a = bgmFind();
  if (!a) return;

  // sync baseVol theo volume hiện tại khi stack rỗng
  if (BGM.stack.length === 0 && typeof a.volume === "number") BGM.baseVol = a.volume;

  const target = (mode === "mic") ? 0.0 : 0.08;
  BGM.stack.push(target);
  bgmFadeTo(Math.min(...BGM.stack), 120);
}

function bgmDuckOff(){
  const a = bgmFind();
  if (!a) return;

  if (BGM.stack.length > 0) BGM.stack.pop(); // ✅ no underflow

  if (BGM.stack.length === 0) bgmFadeTo(BGM.baseVol, 220);
  else bgmFadeTo(Math.min(...BGM.stack), 120);
}

window.addEventListener("engstudio:bgm", (e) => bgmBind(e.detail?.audio));

/* ===== Auto narration gate (global, 1-time) ===== */
let __userInteracted = false;
document.addEventListener("pointerdown", () => { __userInteracted = true; }, { once: true, capture: true });
document.addEventListener("keydown", () => { __userInteracted = true; }, { once: true, capture: true });

let __lastNarratedKey = "";
function autoNarrate(key, text){
  if (!__userInteracted) return;
  if (__lastNarratedKey === key) return;
  __lastNarratedKey = key;

  // delay nhẹ để UI render xong, tránh “đọc hụt”
  setTimeout(() => speak(text, "en-US"), 140);
}

/* ===== Speech (TTS) ===== */
/* ===== Speech (TTS) ===== */
let ttsFailsafe = 0;

function speak(text, lang="en-US"){
  if (!("speechSynthesis" in window)) {
    logLine("TTS not supported in this browser.");
    return false;
  }

  // duck immediately
  bgmDuckOn("tts");

  clearTimeout(ttsFailsafe);
  ttsFailsafe = setTimeout(() => {
    // fallback nếu onend không fire
    bgmDuckOff();
  }, 8000);

  const u = new SpeechSynthesisUtterance(text);
  u.lang = lang;

  // choose voice
  const voices = window.speechSynthesis.getVoices?.() || [];
  const v = voices.find(v => (v.lang || "").toLowerCase().startsWith("en")) || null;
  if (v) u.voice = v;

  u.onend = () => { clearTimeout(ttsFailsafe); bgmDuckOff(); };
  u.onerror = () => { clearTimeout(ttsFailsafe); bgmDuckOff(); };

  try { window.speechSynthesis.cancel(); } catch {}
  try { window.speechSynthesis.speak(u); } catch {
    clearTimeout(ttsFailsafe);
    bgmDuckOff();
    return false;
  }

  return true;
}

/* ===== helpers ===== */
function logLine(msg){
  if (!el.log) return;
  const t = new Date();
  const stamp = `${String(t.getHours()).padStart(2,"0")}:${String(t.getMinutes()).padStart(2,"0")}:${String(t.getSeconds()).padStart(2,"0")}`;
  el.log.textContent = `SYSTEM LOG [${stamp}]: ${msg}`;
}

function ensureDaily(){
  const day = todayKey();
  if (state.lastDay !== day) {
    if (state.lastDay) {
      const prev = new Date(state.lastDay);
      const cur = new Date(day);
      const diffDays = Math.round((cur - prev) / (1000*60*60*24));
      state.streak = diffDays === 1 ? (state.streak + 1) : 1;
    } else {
      state.streak = 1;
    }
    state.lastDay = day;
    state.daily = { day, vocabDone: 0, listenDone: 0, speakDone: 0, bonusClaimed: false };
    saveState(state);
  }
}

function addXP(amount){
  amount = Math.round(amount);
  state.xp += amount;

  while (state.xp >= xpToNext(state.level)) {
    state.xp -= xpToNext(state.level);
    state.level += 1;
    logLine(`LEVEL UP → LEVEL ${state.level}!`);
  }

  saveState(state);
  renderStats();
}

function maybeClaimDailyBonus(){
  const d = state.daily;
  if (!d || d.bonusClaimed) return;

  const ok = (d.vocabDone >= 5) && (d.listenDone >= 3) && (d.speakDone >= 1);
  if (ok) {
    d.bonusClaimed = true;
    addXP(LANG_DATA.daily.bonusXP);
    logLine(`DAILY BONUS: +${LANG_DATA.daily.bonusXP} XP`);
  }
  saveState(state);
  renderDaily();
}

function renderStats(){
  if (el.badge) el.badge.textContent = `LEVEL ${state.level}`;
  if (el.sub) el.sub.textContent = `XP TO NEXT: ${state.xp}/${xpToNext(state.level)}`;
  if (el.xp) el.xp.textContent = String(state.xp);
  if (el.streak) el.streak.textContent = String(state.streak);
  if (el.rank) el.rank.textContent = rankFromLevel(state.level);
}

function renderDaily(){
  if (el.dailyDesc) el.dailyDesc.textContent = LANG_DATA.daily.desc;
  if (el.dailyBonus) el.dailyBonus.textContent = `+${LANG_DATA.daily.bonusXP} XP`;

  const d = state.daily;
  if (!d) return;

  const parts = [
    `VOCAB ${d.vocabDone}/5`,
    `LISTEN ${d.listenDone}/3`,
    `SPEAK ${d.speakDone}/1`,
    d.bonusClaimed ? "BONUS ✅" : "BONUS ⏳"
  ];
  logLine(`DAILY: ${parts.join(" • ")}`);
}

/* ===== Knowledge Dock ===== */
async function copyText(txt){
  try{
    await navigator.clipboard.writeText(txt);
    logLine("Copied to clipboard.");
  }catch{
    // fallback
    const ta = document.createElement("textarea");
    ta.value = txt;
    document.body.appendChild(ta);
    ta.select();
    try{ document.execCommand("copy"); logLine("Copied to clipboard."); }catch{}
    ta.remove();
  }
}
function renderKnowledge(){
  const day = todayKey();
  const h = hashFromString(day);
  const p = LANG_DATA.knowledge.phrases[h % LANG_DATA.knowledge.phrases.length];
  const g = LANG_DATA.knowledge.grammar[(h >> 2) % LANG_DATA.knowledge.grammar.length];
  const r = LANG_DATA.knowledge.pronunciation[(h >> 4) % LANG_DATA.knowledge.pronunciation.length];

  if (el.kdPhrase) el.kdPhrase.textContent = p;
  if (el.kdGrammar) el.kdGrammar.textContent = g;
  if (el.kdPron) el.kdPron.textContent = r;

  el.kdPhraseSay?.addEventListener("click", () => speak(p));
  el.kdGrammarSay?.addEventListener("click", () => speak(g));
  el.kdPronSay?.addEventListener("click", () => speak(r));

  el.kdPhraseCopy?.addEventListener("click", () => copyText(p));
  el.kdGrammarCopy?.addEventListener("click", () => copyText(g));
  el.kdPronCopy?.addEventListener("click", () => copyText(r));
}

/* ===== Overlay control ===== */
function openModule(mode){
  currentMode = mode;
  el.overlay?.classList.add("show");
  el.overlay?.setAttribute("aria-hidden","false");

  if (mode === "vocab") renderVocab();
  if (mode === "listen") renderListening();
  if (mode === "speak") renderSpeaking();
  if (mode === "story") renderStory();
}
function closeModule(){
  currentMode = null;
  el.overlay?.classList.remove("show");
  el.overlay?.setAttribute("aria-hidden","true");
  stopRecognitionHard();
}

/* ===== Vocab ===== */
let vocab = { deckId: "basic", idx: 0, flipped: false };
function getDeck(deckId){
  return LANG_DATA.vocabDecks.find(d => d.id === deckId) || LANG_DATA.vocabDecks[0];
}
function vocabNext(){
  const deck = getDeck(vocab.deckId);
  vocab.idx = (vocab.idx + 1) % deck.cards.length;
  vocab.flipped = false;
  renderVocab();
}
function vocabFlip(){
  vocab.flipped = !vocab.flipped;
  renderVocab();
}
function vocabMark(know){
  if (state.daily) {
    state.daily.vocabDone = clamp(state.daily.vocabDone + 1, 0, 999);
    saveState(state);
  }
  addXP(know ? 12 : 6);
  maybeClaimDailyBonus();
  vocabNext();
}
function renderVocab(){
  const deck = getDeck(vocab.deckId);
  const card = deck.cards[vocab.idx];

  el.modTitle.textContent = "VOCABULARY";
  el.modSub.textContent = `${deck.name} • card ${vocab.idx+1}/${deck.cards.length} • tap to flip`;

  // header buttons
  el.tts.textContent = "🔊 SAY WORD";
  el.skip.textContent = "⟳ NEXT";
  el.tts.onclick = () => speak(card.w);
  el.skip.onclick = () => vocabNext();

  el.body.innerHTML = `
    <div class="fc-wrap">
      <div>
        <div class="flashcard" id="flashcard">
          ${!vocab.flipped ? `
            <div>
              <div class="word">${card.w}</div>
              <div class="phonetic">${card.p}</div>
              <div class="meaning">Tap to reveal meaning</div>
            </div>
          ` : `
            <div>
              <div class="word">${card.w}</div>
              <div class="phonetic">${card.p}</div>
              <div class="meaning"><b>Meaning:</b> ${card.m}</div>
              <div class="example"><b>Example:</b> ${card.ex}</div>
            </div>
          `}
        </div>

        <div class="fc-actions">
          <button class="cyber-btn sm warn" id="btn-again" type="button">AGAIN</button>
          <button class="cyber-btn sm" id="btn-know" type="button">I KNOW</button>
          <button class="cyber-btn sm" id="btn-say-ex" type="button">🔊 SAY EXAMPLE</button>
        </div>

        <div class="prompt-box" style="margin-top:12px;">
          Tip: nghe từ → flip → nghe ví dụ → bấm “I KNOW”.
        </div>
      </div>

      <div class="deck-panel">
        <div class="deck-title">DECKS</div>
        <div class="deck-list">
          ${LANG_DATA.vocabDecks.map(d => `
            <button class="deck-btn ${d.id === vocab.deckId ? "active" : ""}" data-deck="${d.id}">
              <b>${d.name}</b><br/>
              <span style="opacity:.75;font-size:12px;">${d.desc}</span>
            </button>
          `).join("")}
        </div>
      </div>
    </div>
  `;

  document.getElementById("flashcard")?.addEventListener("click", vocabFlip);
  document.getElementById("btn-again")?.addEventListener("click", () => vocabMark(false));
  document.getElementById("btn-know")?.addEventListener("click", () => vocabMark(true));
  document.getElementById("btn-say-ex")?.addEventListener("click", () => speak(card.ex));

  document.querySelectorAll("[data-deck]")?.forEach(btn => {
    btn.addEventListener("click", () => {
      vocab.deckId = btn.dataset.deck;
      vocab.idx = 0;
      vocab.flipped = false;
      renderVocab();
    });
  });

  logLine(`VOCAB: ${card.w}`);
}

/* ===== Listening ===== */
let listen = { idx: 0, locked: false };
function listenNext(){
  listen.idx = (listen.idx + 1) % LANG_DATA.listening.length;
  listen.locked = false;
  renderListening();
}
function renderListening(){
  const item = LANG_DATA.listening[listen.idx];

  el.modTitle.textContent = "LISTENING";
  el.modSub.textContent = `Question ${listen.idx+1}/${LANG_DATA.listening.length} • press PLAY`;

  el.tts.textContent = "🔊 PLAY";
  el.skip.textContent = "⟳ NEXT";
  el.tts.onclick = () => {
    speak(item.text);
    logLine("LISTEN: playing audio...");
  };
  el.skip.onclick = () => listenNext();

  el.body.innerHTML = `
    <div class="prompt-box">
      <b>${item.question}</b><br/>
      Press <b>PLAY</b> then choose.
    </div>

    <div class="choice-grid" id="choice-grid">
      ${item.choices.map((c, i) => `
        <button class="choice-btn" data-i="${i}">
          <b>${String.fromCharCode(65+i)}.</b> ${c}
        </button>
      `).join("")}
    </div>
  `;

  document.querySelectorAll(".choice-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      if (listen.locked) return;
      listen.locked = true;

      const picked = parseInt(btn.dataset.i, 10);
      const buttons = [...document.querySelectorAll(".choice-btn")];

      buttons.forEach((b, i) => {
        if (i === item.answer) b.classList.add("ok");
        if (i === picked && picked !== item.answer) b.classList.add("bad");
        b.disabled = true;
      });

      const correct = picked === item.answer;
      addXP(correct ? 18 : 8);

      if (state.daily) {
        state.daily.listenDone = clamp(state.daily.listenDone + 1, 0, 999);
        saveState(state);
      }
      maybeClaimDailyBonus();

      logLine(correct ? "LISTEN: ✅ correct" : "LISTEN: ❌ try again");
      setTimeout(listenNext, 900);
    });
  });
}

/* ===== Speaking (FIX TRIỆT ĐỂ) ===== */
let speakM = { idx: 0, rec: null, running: false };
function SRClass(){
  return window.SpeechRecognition || window.webkitSpeechRecognition || null;
}
function makeRecognizer(){
  const SR = SRClass();
  if (!SR) return null;
  const r = new SR();
  r.lang = "en-US";
  r.interimResults = true;
  r.continuous = false;
  return r;
}
function stopRecognitionHard(){
  try{
    if (speakM.rec) {
      speakM.rec.onresult = null;
      speakM.rec.onend = null;
      speakM.rec.onerror = null;
      speakM.rec.abort?.();
    }
  }catch{}
  speakM.rec = null;
  speakM.running = false;
  bgmDuckOff();
}

function renderSpeaking(){
  const target = LANG_DATA.speaking[speakM.idx];

  el.modTitle.textContent = "SPEAKING";
  el.modSub.textContent = `Press PLAY → then START and speak`;

  el.tts.textContent = "🔊 PLAY";
  el.skip.textContent = "⟳ NEXT";
  el.tts.onclick = () => speak(target);
  el.skip.onclick = () => {
    stopRecognitionHard();
    speakM.idx = (speakM.idx + 1) % LANG_DATA.speaking.length;
    renderSpeaking();
  };

  const hasSR = !!SRClass();

  el.body.innerHTML = `
    <div class="spk-box">
      <div class="spk-target">🎯 ${target}</div>

      <div class="spk-row">
        <button class="cyber-btn sm" id="btn-start-spk" type="button" ${hasSR ? "" : "disabled"}>● START</button>
        <button class="cyber-btn sm warn" id="btn-stop-spk" type="button" disabled>■ STOP</button>
        <button class="cyber-btn sm" id="btn-next-spk" type="button">⟳ NEXT</button>
      </div>

      <div class="spk-out" id="spk-out">
        ${hasSR ? "Press START and speak clearly." : "SpeechRecognition not supported here. Use Chrome/Edge (HTTPS/localhost)."}
      </div>
      <div class="score-pill" id="spk-score" style="display:none;">SCORE: —</div>

      <div class="prompt-box" style="margin-top:12px;">
        Tip: nói chậm + rõ. Chú ý từ mục tiêu. Nhấn STOP để chấm điểm.
      </div>
    </div>
  `;

  const out = document.getElementById("spk-out");
  const scoreEl = document.getElementById("spk-score");
  const startBtn = document.getElementById("btn-start-spk");
  const stopBtn = document.getElementById("btn-stop-spk");
  const nextBtn = document.getElementById("btn-next-spk");

  nextBtn?.addEventListener("click", () => {
    stopRecognitionHard();
    speakM.idx = (speakM.idx + 1) % LANG_DATA.speaking.length;
    renderSpeaking();
  });

  if (!hasSR) return;

  // robust start/stop (create new recognizer each time)
  let finalText = "";
  let starting = false;

  function cleanup({ keepDuck = false } = {}) {
    try{
      if (speakM.rec) {
        speakM.rec.onresult = null;
        speakM.rec.onend = null;
        speakM.rec.onerror = null;
        speakM.rec.abort?.();
      }
    }catch{}
    speakM.rec = null;
    speakM.running = false;
    starting = false;

    startBtn.disabled = false;
    stopBtn.disabled = true;

    if (!keepDuck) bgmDuckOff();
  }

  function wireAndStart(){
    const r = makeRecognizer();
    if (!r) {
      out.textContent = "SpeechRecognition not available.";
      cleanup();
      return;
    }
    speakM.rec = r;

    r.onstart = () => {
      speakM.running = true;
      starting = false;
      stopBtn.disabled = false;
      out.textContent = "Listening…";
    };

    r.onresult = (ev) => {
      let txt = "";
      for (let i = ev.resultIndex; i < ev.results.length; i++) {
        txt += ev.results[i][0].transcript;
        if (ev.results[i].isFinal) finalText = txt;
      }
      out.textContent = txt.trim() ? `You said: ${txt}` : "Listening…";
    };

    r.onerror = (e) => {
      out.textContent = `Mic error: ${e?.error || "unknown"}`;
      cleanup();
    };

    r.onend = () => {
      const said = finalText || "";
      cleanup({ keepDuck: false });

      if (!said.trim()) {
        scoreEl.style.display = "inline-flex";
        scoreEl.textContent = "SCORE: —";
        logLine("SPEAK: stopped.");
        return;
      }

      const score = Math.round(similarity(said, target) * 100);
      scoreEl.style.display = "inline-flex";
      scoreEl.textContent = `SCORE: ${score}%`;

      addXP(score >= 70 ? 28 : 14);

      if (state.daily) {
        state.daily.speakDone = clamp(state.daily.speakDone + 1, 0, 999);
        saveState(state);
      }
      maybeClaimDailyBonus();

      // micro tips
      if (score < 70) {
        out.textContent = `Tip: try slower. Focus words: ${target}`;
      }

      logLine(`SPEAK: score ${score}%`);
      finalText = "";
    };

    try {
      r.start();
    } catch {
      setTimeout(() => {
        try { r.start(); } catch { cleanup(); }
      }, 180);
    }
  }

  startBtn?.addEventListener("click", () => {
    if (starting || speakM.running) return;
    starting = true;

    // stop any TTS so mic hears clean
    try { window.speechSynthesis?.cancel?.(); } catch {}

    bgmDuckOn("mic");

    scoreEl.style.display = "none";
    out.textContent = "Listening…";
    finalText = "";

    startBtn.disabled = true;
    stopBtn.disabled = true;

    cleanup({ keepDuck: true });
    requestAnimationFrame(() => wireAndStart());
  });

  stopBtn?.addEventListener("click", () => {
    cleanup({ keepDuck: false });
  });
}

/* ===== Story ===== */
let story = { node: state.storyNode || LANG_DATA.story.start };
function storyGo(nextId){
  story.node = nextId;
  state.storyNode = nextId;
  saveState(state);
  renderStory();
}

function renderStory(){
  const packs = LANG_DATA.storyPacks;
  if (!packs) {
    el.body.innerHTML = `<div class="prompt-box">Missing storyPacks in langData.js</div>`;
    return;
  }

  // state storage
  state.storyPackId = state.storyPackId || null;
  state.storyNodeByPack = state.storyNodeByPack || {};

  // Header: story UX gọn
  el.modTitle.textContent = "STORY";
  el.modSub.textContent = "Auto voice on new scene • Use REPLAY to listen again";

  el.tts.textContent = "🔊 REPLAY";
  el.skip.textContent = "↺ PLOTS";

  el.skip.onclick = () => {
    state.storyPackId = null;
    saveState(state);
    renderStory();
  };

  // --- 1) Plot select screen ---
  if (!state.storyPackId) {
    el.tts.onclick = () => {}; // no replay in plot select

    el.body.innerHTML = `
      <div class="prompt-box">
        Choose your adventure on Pandora. Each story is short, cinematic, and kid-friendly.
      </div>

      <div class="story-grid" style="margin-top:12px; display:grid; grid-template-columns:repeat(3,1fr); gap:12px;">
        <button class="tile story-card" data-pack="pandora_valley">
          <div class="tile-emoji">🌌</div>
          <div class="tile-name">Bioluminescent Valley</div>
          <div class="tile-desc">Glowing plants • mystery mist • safe camp</div>
        </button>

        <button class="tile story-card" data-pack="floating_mountains">
          <div class="tile-emoji">⛰️</div>
          <div class="tile-name">Floating Mountains</div>
          <div class="tile-desc">Storm run • root bridge • crystal cave</div>
        </button>

        <button class="tile story-card" data-pack="mirror_river">
          <div class="tile-emoji">🌊</div>
          <div class="tile-name">River of Mirrors</div>
          <div class="tile-desc">Giant calm creature • respect nature • safe crossing</div>
        </button>
      </div>

      <div class="prompt-box" style="margin-top:12px;">
        Tip: pinch + drag to scroll if needed.
      </div>
    `;

    el.body.querySelectorAll("[data-pack]").forEach(btn => {
      btn.addEventListener("click", () => {
        const packId = btn.dataset.pack;
        state.storyPackId = packId;
        state.storyNodeByPack[packId] = packs[packId].start;
        saveState(state);
        renderStory();
      });
    });

    return;
  }

  // --- 2) Active plot ---
  const packId = state.storyPackId;
  const pack = packs[packId];

  // safety fallback
  if (!pack) {
    state.storyPackId = null;
    saveState(state);
    renderStory();
    return;
  }

  const nodeId = state.storyNodeByPack[packId] || pack.start;
  const node = pack.nodes[nodeId] || pack.nodes[pack.start];

  el.modSub.textContent = `${pack.title}`;

  // REPLAY reads current scene
  el.tts.onclick = () => speak(node.text, "en-US");

  // Render scene
  el.body.innerHTML = `
    <div class="story-box">
      <div style="font-weight:900; letter-spacing:3px; text-transform:uppercase; margin-bottom:8px; opacity:.9;">
        Scene: ${nodeId}
      </div>
      <div>${node.text}</div>
    </div>

    <div class="story-choices" style="margin-top:12px;">
      ${node.choices.map((c) => `
        <button class="choice-btn story-choice" data-next="${c.next}" style="min-width:260px;">
          ${c.label}
        </button>
      `).join("")}
    </div>

    <div class="spk-row" style="margin-top:12px;">
      <button class="cyber-btn sm warn" id="btn-restart-plot" type="button">↺ RESTART PLOT</button>
      <button class="cyber-btn sm" id="btn-back-plots" type="button">↺ BACK TO PLOTS</button>
    </div>
  `;

  // Auto voice on entering new node (only once per node)
  if (node.autoSay !== false) {
    autoNarrate(`${packId}:${nodeId}`, node.text);
  }

  // Choices
  el.body.querySelectorAll("[data-next]").forEach(btn => {
    btn.addEventListener("click", () => {
      const next = btn.dataset.next;

      if (next === "__PLOTS__") {
        state.storyPackId = null;
        saveState(state);
        renderStory();
        return;
      }

      state.storyNodeByPack[packId] = next;
      saveState(state);

      // reward tiny XP for progressing story
      addXP(10);
      renderStory();
    });
  });

  document.getElementById("btn-restart-plot")?.addEventListener("click", () => {
    state.storyNodeByPack[packId] = pack.start;
    saveState(state);
    renderStory();
  });

  document.getElementById("btn-back-plots")?.addEventListener("click", () => {
    state.storyPackId = null;
    saveState(state);
    renderStory();
  });
}

/* ===== Galaxy wiring ===== */
function toggleFullscreen(){
  const doc = document;
  const root = document.documentElement;
  if (!doc.fullscreenElement) root.requestFullscreen?.().catch(()=>{});
  else doc.exitFullscreen?.().catch(()=>{});
}

function bindGalaxy(){
  document.querySelectorAll(".tile[data-mode]")?.forEach(btn => {
    btn.addEventListener("click", () => openModule(btn.dataset.mode));
  });

  document.querySelectorAll("[data-quick]")?.forEach(btn => {
    btn.addEventListener("click", () => openModule(btn.dataset.quick));
  });

  el.close?.addEventListener("click", closeModule);
  el.fs?.addEventListener("click", toggleFullscreen);

  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && el.overlay?.classList.contains("show")) closeModule();
  });
}

/* ===== Boot ===== */
function boot(){
  ensureDaily();
  renderStats();
  renderDaily();
  renderKnowledge();
  bindGalaxy();

  // preload voices list
  if ("speechSynthesis" in window) {
    window.speechSynthesis.getVoices();
    window.speechSynthesis.onvoiceschanged = () => window.speechSynthesis.getVoices();
  }

  // bind bgm if already ready
  if (window.__ENGSTUDIO_BGM__) bgmBind(window.__ENGSTUDIO_BGM__);

  logLine("LANGUAGE CORE ONLINE");
}
boot();
