// 简单音效（WebAudio 合成，无需音频文件）+ 中文朗读
let ctx = null;
export const settings = { sound: true, voice: true };
try {
  const s = JSON.parse(localStorage.getItem('duckcity.settings') || '{}');
  Object.assign(settings, s);
} catch (e) { /* 无本地存储也能玩 */ }
export function saveSettings() {
  try { localStorage.setItem('duckcity.settings', JSON.stringify(settings)); } catch (e) { /* ignore */ }
}

function ac() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; }
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}
export function unlockAudio() { ac(); }

function tone(freq, dur, type = 'sine', vol = 0.15, when = 0, slide = 0) {
  if (!settings.sound) return;
  const c = ac(); if (!c) return;
  const t = c.currentTime + when;
  const o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(c.destination);
  o.start(t); o.stop(t + dur + 0.05);
}

export const sfx = {
  quack(pitch = 1) { tone(520 * pitch, 0.09, 'square', 0.06, 0, -200); tone(420 * pitch, 0.12, 'sawtooth', 0.04, 0.06, -150); },
  jump() { tone(300, 0.18, 'sine', 0.12, 0, 400); },
  move() { tone(660, 0.05, 'triangle', 0.07); },
  click() { tone(880, 0.07, 'triangle', 0.1); tone(1320, 0.05, 'sine', 0.05, 0.03); },
  good() { tone(660, 0.1, 'triangle', 0.12); tone(990, 0.16, 'triangle', 0.12, 0.08); },
  bad() { tone(220, 0.18, 'sawtooth', 0.07, 0, -80); },
  open() { tone(440, 0.08, 'sine', 0.1); tone(660, 0.1, 'sine', 0.1, 0.07); },
  close() { tone(660, 0.08, 'sine', 0.08); tone(440, 0.1, 'sine', 0.08, 0.07); },
  win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.25, 'triangle', 0.14, i * 0.11)); tone(1568, 0.5, 'sine', 0.08, 0.45); },
  step() { tone(140 + Math.random() * 40, 0.04, 'sine', 0.03); },
};

let frVoice = null;
function pickVoice() {
  if (!('speechSynthesis' in window)) return;
  const vs = speechSynthesis.getVoices();
  // 法语语音：优先法国法语里比较自然的声音（Google / Microsoft 在线语音）
  const fr = vs.filter((v) => /^fr/i.test(v.lang));
  frVoice = fr.find((v) => /fr[-_]FR/i.test(v.lang) && /Google|Natural|Online|Amélie|Thomas|Denise/i.test(v.name)) || fr.find((v) => /fr[-_]FR/i.test(v.lang)) || fr[0] || null;
}
if ('speechSynthesis' in window) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }

export function say(text) {
  if (!settings.voice || !('speechSynthesis' in window)) return;
  try {
    speechSynthesis.cancel();
    const clean = text.replace(/[\u{1F300}-\u{1FAFF}\u2600-\u27BF]/gu, '').replace(/<[^>]+>/g, '');
    const u = new SpeechSynthesisUtterance(clean);
    u.lang = 'fr-FR'; u.rate = 1.0; u.pitch = 1.1;
    if (frVoice) u.voice = frVoice;
    speechSynthesis.speak(u);
  } catch (e) { /* ignore */ }
}
export function stopSay() { try { speechSynthesis.cancel(); } catch (e) { /* ignore */ } }
