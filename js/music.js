// js/music.js
// Nhạc nền. Trang chủ và bản đồ phát luân phiên hai bài; vào màn chơi thì mỗi hành tinh có bài riêng, lặp liền mạch.
// Nghe thử cả bộ ở tools/nghe-nhac.html.
import { audioContext, gainOf, isMuted, setMuted } from "./sfx.js";

// gain: đưa các bài về cùng độ to, tính từ độ to đo bằng ffmpeg (LUFS). rounds: số vòng trước khi nhường bài kia ở sảnh chờ.
export const TRACKS = {
  "a-home": { title: "Stage Select", by: "Juhani Junkala", gain: 0.2, rounds: 4 }, "b-home": { title: "Simple menu loop", by: "polosik", gain: 0.25, rounds: 1 },
  // Mỗi hành tinh một kiểu nhạc cụ, để nghe là biết đang ở đâu.
  "p-meadow": { title: "Gone Fishin'", by: "You're Perfect Studio", gain: 0.227 }, // đàn banjo
  "p-hill": { title: "Feel good island", by: "Brandon75689", gain: 0.309 }, // marimba
  "p-forest": { title: "Town Theme", by: "cynicmusic", gain: 0.195 }, // đàn hạc và sáo
  "p-season": { title: "Snow Globe", by: "Bobjt", gain: 0.182 }, // rải nốt như tuyết rơi
  "p-bell": { title: "Happy Lullaby", by: "cynicmusic", gain: 0.184 }, // chuông
  "p-ring": { title: "Clocktower", by: "KiluaBoy", gain: 0.507 }, // tiếng đồng hồ
  "p-night": { title: "Magic Space", by: "CodeManu", gain: 0.211 }, // điện tử
  "p-garden": { title: "Apple Cider", by: "Zane Little Music", gain: 0.24 }, // ấm cúng
  "p-cloud": { title: "Napping on a Cloud", by: "congusbongus", gain: 0.24 }, // nhạc chip thong thả
  "p-beacon": { title: "Seaside Village", by: "KarateStudios", gain: 0.309 }, // làng chài ven biển
  "p-mystery": { title: "Krakatoa", by: "Kistol", gain: 0.272 }, // trống bộ lạc
};
export const LOBBY = ["a-home", "b-home"];
export const PLANETS = Object.fromEntries(["meadow", "hill", "forest", "season", "bell", "ring", "night", "garden", "cloud", "beacon", "mystery"].map((id) => [id, `p-${id}`]));

const SPOT = "smartnodes_music_spot", CROSS = 2.4; // hai bài gối lên nhau bấy nhiêu giây
// Nhớ mỗi bài đang dở ở giây nào, và sảnh chờ đang tới bài thứ mấy.
const recall = () => { try { return JSON.parse(sessionStorage.getItem(SPOT)) ?? {}; } catch { return {}; } }, note = (key, v) => { try { sessionStorage.setItem(SPOT, JSON.stringify({ ...recall(), [key]: v })); } catch { /* sang trang thì phát lại từ đầu */ } };

let now = null; // { name, source, volume, began, length }
const played = () => audioContext().currentTime - now.began;

// next: tới lúc nhường bài thì gọi, dùng ở sảnh chờ.
export async function playTrack(name, next) {
  stopMusic(1);
  const mine = (now = { name });
  try {
    const ctx = audioContext(), buffer = await ctx.decodeAudioData(await (await fetch(new URL(`../assets/audio/${name}.ogg`, import.meta.url))).arrayBuffer());
    if (now !== mine) return;
    const source = Object.assign(ctx.createBufferSource(), { buffer, loop: true }), volume = ctx.createGain(), whole = buffer.duration * (TRACKS[name].rounds ?? 1);
    source.connect(volume).connect(ctx.destination);
    // Quay lại bài cũ thì phát tiếp từ chỗ đang dở.
    const from = Number(recall()[name]) % whole || 0;
    source.start(0, from % buffer.duration);
    Object.assign(mine, { source, volume, began: ctx.currentTime - from, length: whole });
    volume.gain.value = 0;
    fade();
    // Trình duyệt chỉ cho phát sau lần bấm hoặc gõ phím thật đầu tiên. Với ngón tay thì lúc nhấc lên mới tính. Lúc còn chờ thì đồng hồ của nhạc cũng đứng yên.
    if (ctx.state === "suspended") { const wake = () => ctx.resume(); wake().catch(() => {}); for (const type of ["pointerdown", "pointerup", "touchend", "keydown"]) addEventListener(type, wake, { once: true }); }
    const watch = () => { if (now !== mine) return; const left = whole - CROSS - played(); if (left > 0.05) setTimeout(watch, Math.max(250, left * 1000)); else { next(); note(name, 0); } };
    if (next) watch();
  } catch (e) { console.warn("Không phát được nhạc:", e); }
}

const fade = (seconds = 0.8) => now?.volume?.gain.setTargetAtTime(TRACKS[now.name].gain * gainOf("music"), audioContext().currentTime, seconds / 3);

// seconds: nhỏ dần trong bao lâu rồi mới tắt hẳn. Rời trang thì tắt ngay.
export function stopMusic(seconds = 0) {
  if (now?.source) {
    const { source, volume, name, length } = now, t = audioContext().currentTime;
    note(name, played() % length);
    volume.gain.setTargetAtTime(0, t, seconds / 3 || 0.001);
    source.stop(t + seconds * 1.8);
  }
  now = null;
}

// Sảnh chờ: hết bài này thì tới bài kia. Bài đang nghe dở ở trang trước thì nghe tiếp.
function lobby(i = recall().lobby === 1 ? 1 : 0) { note("lobby", i); playTrack(LOBBY[i], () => lobby((i + 1) % LOBBY.length)); }

// place: "home", hoặc tên một hành tinh. Mở thiết bị âm thanh có khi mất nửa giây, nên đợi trang vẽ xong đã.
export function startMusic(place) {
  const go = () => (place === "home" ? lobby() : playTrack(PLANETS[place]));
  if (globalThis.requestIdleCallback) requestIdleCallback(go, { timeout: 2500 }); else setTimeout(go, 600);
  addEventListener("pagehide", () => stopMusic());
}
export const playing = () => now && { name: now.name, at: now.source ? played() : null };

export const muted = isMuted;
export function mute(on) { setMuted(on); fade(0.2); }
export const freshen = () => fade(0.2); // vừa đổi âm lượng
