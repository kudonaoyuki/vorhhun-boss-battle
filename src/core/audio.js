// Procedural Web Audio API sound effects (zero external assets)
class SoundFX {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.noiseBuf = null;
  }
  init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    this.ctx = new AudioCtx();
    const len = this.ctx.sampleRate * 1.0;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    this.noiseBuf = buf;
  }
  toggle() {
    this.enabled = !this.enabled;
    return this.enabled;
  }
  _ready() {
    return this.enabled && this.ctx && this.ctx.state === 'running';
  }
  swing(pitch = 1.0) {
    if (!this._ready()) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1400 * pitch, t);
    filter.frequency.exponentialRampToValueAtTime(420 * pitch, t + 0.14);
    filter.Q.value = 1.6;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(0.18, t + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
    src.connect(filter).connect(gain).connect(this.ctx.destination);
    src.start(t);
    src.stop(t + 0.16);
  }
  hit(isCrit = false) {
    if (!this._ready()) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = isCrit ? 'sawtooth' : 'triangle';
    osc.frequency.setValueAtTime(isCrit ? 260 : 185, t);
    osc.frequency.exponentialRampToValueAtTime(60, t + 0.12);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(isCrit ? 0.22 : 0.15, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + 0.14);

    // crisp metallic overtone
    const ping = this.ctx.createOscillator();
    ping.type = 'sine';
    ping.frequency.setValueAtTime(isCrit ? 1240 : 880, t);
    ping.frequency.exponentialRampToValueAtTime(isCrit ? 620 : 440, t + 0.08);
    const pg = this.ctx.createGain();
    pg.gain.setValueAtTime(isCrit ? 0.09 : 0.05, t);
    pg.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
    ping.connect(pg).connect(this.ctx.destination);
    ping.start(t);
    ping.stop(t + 0.1);
  }
  dash() {
    if (!this._ready()) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const f = this.ctx.createBiquadFilter();
    f.type = 'highpass';
    f.frequency.setValueAtTime(550, t);
    f.frequency.exponentialRampToValueAtTime(2200, t + 0.16);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.22, t + 0.04);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
    src.connect(f).connect(g).connect(this.ctx.destination);
    src.start(t);
    src.stop(t + 0.25);
  }
  whirlwind() {
    if (!this._ready()) return;
    const t = this.ctx.currentTime;
    for (let i = 0; i < 3; i++) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      const f = this.ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.setValueAtTime(650 + i * 240, t + i * 0.13);
      f.frequency.exponentialRampToValueAtTime(1600, t + i * 0.13 + 0.11);
      f.Q.value = 1.4;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, t + i * 0.13);
      g.gain.linearRampToValueAtTime(0.16, t + i * 0.13 + 0.04);
      g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.13 + 0.15);
      src.connect(f).connect(g).connect(this.ctx.destination);
      src.start(t + i * 0.13);
      src.stop(t + i * 0.13 + 0.16);
    }
  }
  thunder() {
    if (!this._ready()) return;
    const t = this.ctx.currentTime;
    // electric snap
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.setValueAtTime(4200, t);
    f.frequency.exponentialRampToValueAtTime(160, t + 0.65);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.32, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.68);
    src.connect(f).connect(g).connect(this.ctx.destination);
    src.start(t);
    src.stop(t + 0.7);
    // deep crack
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(160, t);
    osc.frequency.exponentialRampToValueAtTime(34, t + 0.45);
    const og = this.ctx.createGain();
    og.gain.setValueAtTime(0.24, t);
    og.gain.exponentialRampToValueAtTime(0.001, t + 0.48);
    osc.connect(og).connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + 0.5);
  }
  slam() {
    if (!this._ready()) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(115, t);
    osc.frequency.exponentialRampToValueAtTime(28, t + 0.36);
    const og = this.ctx.createGain();
    og.gain.setValueAtTime(0.42, t);
    og.gain.exponentialRampToValueAtTime(0.001, t + 0.4);
    osc.connect(og).connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + 0.42);

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.setValueAtTime(750, t);
    f.frequency.exponentialRampToValueAtTime(110, t + 0.38);
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.32, t);
    ng.gain.exponentialRampToValueAtTime(0.001, t + 0.4);
    src.connect(f).connect(ng).connect(this.ctx.destination);
    src.start(t);
    src.stop(t + 0.42);
  }
  meteorImpact() {
    if (!this._ready()) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(150, t);
    osc.frequency.exponentialRampToValueAtTime(32, t + 0.28);
    const og = this.ctx.createGain();
    og.gain.setValueAtTime(0.28, t);
    og.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
    osc.connect(og).connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + 0.31);
  }
  partBreak() {
    if (!this._ready()) return;
    const t = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t + i * 0.05);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.18, t + i * 0.05);
      g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.05 + 0.42);
      osc.connect(g).connect(this.ctx.destination);
      osc.start(t + i * 0.05);
      osc.stop(t + i * 0.05 + 0.45);
    });
    this.slam();
  }
  roar() {
    if (!this._ready()) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(92, t);
    osc.frequency.linearRampToValueAtTime(118, t + 0.22);
    osc.frequency.exponentialRampToValueAtTime(42, t + 0.9);
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.setValueAtTime(480, t);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.28, t + 0.12);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.95);
    osc.connect(f).connect(g).connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + 1.0);
  }
  playerHurt() {
    if (!this._ready()) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'square';
    osc.frequency.setValueAtTime(140, t);
    osc.frequency.exponentialRampToValueAtTime(52, t + 0.18);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.16, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
    osc.connect(g).connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + 0.22);
  }
  victory() {
    if (!this._ready()) return;
    const t = this.ctx.currentTime;
    const chord = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    chord.forEach((f, idx) => {
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t + idx * 0.11);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.18, t + idx * 0.11);
      g.gain.exponentialRampToValueAtTime(0.001, t + idx * 0.11 + 1.1);
      osc.connect(g).connect(this.ctx.destination);
      osc.start(t + idx * 0.11);
      osc.stop(t + idx * 0.11 + 1.15);
    });
  }
}

export function createSoundFX() {
  return new SoundFX();
}
