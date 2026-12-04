// Farlight Survey — audio.js
// One job: tiny synthesized sounds (WebAudio, no files, no network).
// Everything is an oscillator blip; the game stays silent until the first
// key press, when the browser allows audio.
export function makeAudio() {
  return { ctx: null, muted: false, hum: null };
}

export function ensureAudio(audio) {
  if (audio.ctx) {
    if (audio.ctx.state === 'suspended') audio.ctx.resume();
    return;
  }
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    audio.ctx = new AC();
  } catch {
    audio.ctx = null;
  }
}

function blip(audio, freq, dur, type, gain, slideTo) {
  if (!audio.ctx || audio.muted) return;
  try {
    const t0 = audio.ctx.currentTime;
    const osc = audio.ctx.createOscillator();
    const g = audio.ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(gain || 0.08, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(g);
    g.connect(audio.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  } catch {
    // Audio is decoration; a failure never breaks the game.
  }
}

export function playScan(audio) { blip(audio, 880, 0.35, 'sine', 0.07, 1760); }
export function playDiscovery(audio) {
  blip(audio, 523, 0.16, 'triangle', 0.09);
  setTimeout(() => blip(audio, 784, 0.22, 'triangle', 0.09), 120);
  setTimeout(() => blip(audio, 1046, 0.3, 'triangle', 0.08), 260);
}
export function playMine(audio) { blip(audio, 220, 0.25, 'square', 0.04, 330); }
export function playDock(audio) { blip(audio, 392, 0.2, 'sine', 0.08, 587); }
export function playHit(audio) { blip(audio, 140, 0.2, 'sawtooth', 0.1, 70); }
export function playEmpty(audio) { blip(audio, 180, 0.3, 'sine', 0.06, 120); }
