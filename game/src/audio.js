// Synthesized sound: every effect and the music loop are built with the
// Web Audio API at run time. No audio files, no network.
export class SoundBank {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.musicGain = null;
    this.muted = false;
    this.musicTimer = 0;
    this.musicStep = 0;
  }

  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.5;
      this.master.connect(this.ctx.destination);
      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.12;
      this.musicGain.connect(this.master);
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }

  tone(freq, dur, type, vol, slideTo) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(g);
    g.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  noise(dur, vol, lowpass) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.master);
    src.start(t0);
  }

  swing() { this.noise(0.09, 0.10, 2600); }
  hit() { this.noise(0.12, 0.32, 1400); this.tone(150, 0.10, 'square', 0.18, 60); }
  heavyHit() { this.noise(0.18, 0.4, 900); this.tone(110, 0.16, 'square', 0.24, 45); }
  block() { this.tone(420, 0.07, 'triangle', 0.2, 300); this.noise(0.06, 0.12, 3200); }
  jump() { this.tone(280, 0.14, 'sine', 0.14, 560); }
  ko() {
    this.tone(220, 0.5, 'sawtooth', 0.22, 55);
    this.noise(0.4, 0.3, 700);
    this.tone(440, 0.3, 'triangle', 0.16, 880);
  }
  round() { this.tone(523, 0.12, 'triangle', 0.2); this.tone(784, 0.2, 'triangle', 0.2); }
  select() { this.tone(660, 0.08, 'triangle', 0.18, 880); }

  // A quiet pentatonic loop, one note per game tick while a fight runs.
  musicTick() {
    if (!this.ctx || this.muted) return;
    const scale = [220, 261.63, 293.66, 329.63, 392, 440, 523.25];
    this.musicStep++;
    if (this.musicStep % 2 !== 0) return;
    const note = scale[(this.musicStep / 2) % scale.length];
    const t0 = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = note;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(0.5, t0 + 0.05);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.55);
    osc.connect(g);
    g.connect(this.musicGain);
    osc.start(t0);
    osc.stop(t0 + 0.6);
    if (this.musicStep % 16 === 14) {
      const bass = this.ctx.createOscillator();
      const bg = this.ctx.createGain();
      bass.type = 'triangle';
      bass.frequency.value = 110;
      bg.gain.setValueAtTime(0.0001, t0);
      bg.gain.exponentialRampToValueAtTime(0.4, t0 + 0.05);
      bg.gain.exponentialRampToValueAtTime(0.001, t0 + 0.9);
      bass.connect(bg);
      bg.connect(this.musicGain);
      bass.start(t0);
      bass.stop(t0 + 1.0);
    }
  }
}
