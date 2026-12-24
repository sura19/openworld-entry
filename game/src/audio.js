// audio.js — every sound is synthesised with WebAudio: wind, birdsong,
// footsteps, cart wheels, water, quest chimes and the festival bell.
// Nothing is loaded; press N to mute.

export function makeAudio() {
  return { ctx: null, master: null, muted: false, birdTimer: 2, started: false };
}
export function startAudio(audio) {
  if (audio.started) return;
  audio.started = true;
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    audio.ctx = ctx;
    audio.master = ctx.createGain();
    audio.master.gain.value = 0.5;
    audio.master.connect(ctx.destination);
    // Soft wind: filtered noise, slowly breathing.
    const len = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) { last = last * 0.98 + (Math.random() * 2 - 1) * 0.02; data[i] = last * 3; }
    const wind = ctx.createBufferSource();
    wind.buffer = buffer; wind.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = 420;
    const windGain = ctx.createGain(); windGain.gain.value = 0.16;
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.07;
    const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.07;
    lfo.connect(lfoGain); lfoGain.connect(windGain.gain);
    wind.connect(filter); filter.connect(windGain); windGain.connect(audio.master);
    wind.start(); lfo.start();
  } catch { /* silent vale is still a vale */ }
}
function tone(audio, freq, dur, type, vol, slideTo) {
  if (!audio.ctx || audio.muted) return;
  const ctx = audio.ctx, t = ctx.currentTime;
  const osc = ctx.createOscillator(), gain = ctx.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain); gain.connect(audio.master);
  osc.start(t); osc.stop(t + dur + 0.02);
}
export function playChime(audio) { tone(audio, 880, 0.5, 'sine', 0.16); tone(audio, 1318, 0.7, 'sine', 0.12); }
export function playPickup(audio) { tone(audio, 1174, 0.25, 'triangle', 0.14, 1568); }
export function playBell(audio) {
  tone(audio, 523, 2.6, 'sine', 0.22); tone(audio, 784, 2.2, 'sine', 0.12); tone(audio, 1046, 1.8, 'sine', 0.08);
}
export function playSplash(audio) { tone(audio, 300, 0.3, 'sine', 0.07, 120); }
export function playThud(audio) { tone(audio, 90, 0.12, 'sine', 0.1, 55); }
export function updateAmbience(audio, dt, daylight) {
  if (!audio.ctx || audio.muted) return;
  audio.birdTimer -= dt;
  if (audio.birdTimer <= 0) {
    audio.birdTimer = 1.5 + Math.random() * 4;
    if (daylight > 0.35) {
      const base = 2100 + Math.random() * 1400;
      tone(audio, base, 0.14, 'sine', 0.035, base * 1.25);
      setTimeout(() => tone(audio, base * 1.1, 0.12, 'sine', 0.03, base * 0.9), 160);
    }
  }
}
export function toggleMute(audio) {
  audio.muted = !audio.muted;
  if (audio.master) audio.master.gain.value = audio.muted ? 0 : 0.5;
  return audio.muted;
}
