/**
 * The story's soundtrack and sound effects, synthesised live with Web Audio.
 * No audio files, no network: everything is oscillators, noise and filters.
 * Browsers only allow sound after a click, so `start()` is called from the Start button.
 */
type Sfx = 'whoosh' | 'pop' | 'tick' | 'ding' | 'coin' | 'levelup' | 'rimshot' | 'sad' | 'buzzer' | 'glitch'
  | 'airhorn' | 'slam' | 'sparkle' | 'click' | 'drop';

const CHORDS = [[220, 261.63, 329.63], [174.61, 220, 261.63], [261.63, 329.63, 392], [196, 246.94, 293.66]]; // Am F C G
const ROOTS = [110, 87.31, 130.81, 98];
const BASS_PAT = [1, 0, 1, 0, 1, 0, 2, 0, 1, 0, 1, 0, 1, 2, 1, 0];

class SoundEngine {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private musicBus!: GainNode;
  private musicFilter!: BiquadFilterNode;
  private sfxBus!: GainNode;
  private noise!: AudioBuffer;
  private timer: ReturnType<typeof setInterval> | null = null;
  private step = 0;
  private next = 0;
  private bpm = 118;
  private _muted = false;
  intensity = 0;

  get available() { return typeof window !== 'undefined' && !!(window.AudioContext || (window as unknown as { webkitAudioContext?: unknown }).webkitAudioContext); }
  get muted() { return this._muted; }
  get running() { return !!this.timer; }

  private ensure(): AudioContext | null {
    if (this.ctx) return this.ctx;
    if (!this.available) return null;
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AC();
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 4;
    this.master = ctx.createGain(); this.master.gain.value = this._muted ? 0 : 0.8;
    this.master.connect(comp).connect(ctx.destination);
    this.musicFilter = ctx.createBiquadFilter(); this.musicFilter.type = 'lowpass'; this.musicFilter.frequency.value = 18000; this.musicFilter.Q.value = 0.7;
    this.musicBus = ctx.createGain(); this.musicBus.gain.value = 0.55;
    this.musicBus.connect(this.musicFilter).connect(this.master);
    this.sfxBus = ctx.createGain(); this.sfxBus.gain.value = 0.9; this.sfxBus.connect(this.master);
    const len = ctx.sampleRate;
    this.noise = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.ctx = ctx;
    return ctx;
  }

  /** Call from a click. Starts the music loop. */
  start() {
    const ctx = this.ensure();
    if (!ctx) return;
    void ctx.resume();
    if (this.timer) return;
    this.step = 0;
    this.next = ctx.currentTime + 0.08;
    this.timer = setInterval(() => this.schedule(), 25);
  }
  stop() {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }
  setMuted(m: boolean) {
    this._muted = m;
    if (this.ctx) this.master.gain.setTargetAtTime(m ? 0 : 0.8, this.ctx.currentTime, 0.05);
  }
  setIntensity(n: number) { this.intensity = Math.max(0, Math.min(3, n)); }

  /** Close the music filter over `secs`, for a build-up before a reveal. */
  build(secs = 1.6) {
    const ctx = this.ctx; if (!ctx) return;
    const f = this.musicFilter.frequency;
    f.cancelScheduledValues(ctx.currentTime);
    f.setValueAtTime(f.value, ctx.currentTime);
    f.exponentialRampToValueAtTime(420, ctx.currentTime + secs);
    this.riser(secs);
  }
  /** Open the filter back up with a hit. */
  drop() {
    const ctx = this.ctx; if (!ctx) return;
    const f = this.musicFilter.frequency;
    f.cancelScheduledValues(ctx.currentTime);
    f.setValueAtTime(18000, ctx.currentTime + 0.01);
    this.play('drop');
  }
  /** Lower the music briefly so a sound effect lands. */
  private duck(t: number, amount = 0.35, len = 0.35) {
    const g = this.musicBus.gain;
    g.cancelScheduledValues(t);
    g.setValueAtTime(0.55 * amount, t);
    g.linearRampToValueAtTime(0.55, t + len);
  }

  // ---------------------------------------------------------------- music
  private schedule() {
    const ctx = this.ctx; if (!ctx) return;
    const sixteenth = 60 / this.bpm / 4;
    while (this.next < ctx.currentTime + 0.12) {
      this.playStep(this.step, this.next, sixteenth);
      this.next += sixteenth;
      this.step = (this.step + 1) % 64;
    }
  }
  private playStep(s: number, t: number, dur: number) {
    const bar = Math.floor(s / 16), i = s % 16, I = this.intensity;
    const chord = CHORDS[bar], root = ROOTS[bar];
    if (I === 0) {
      if (i === 0) this.pad(chord, t, dur * 16, 0.1);
      if (i % 4 === 2) this.hat(t, 0.09);
      if (i % 8 === 0) this.pluck(chord[(s >> 3) % 3] * 2, t, dur * 2);
      return;
    }
    if (i % 4 === 0) this.kick(t);
    if (i % 2 === 1 || I >= 3) this.hat(t, i % 4 === 2 ? 0.11 : 0.06, I >= 3 && i % 4 === 2);
    if (i === 0) this.pad(chord, t, dur * 16, I >= 2 ? 0.035 : 0.05);
    if (I >= 2) {
      if (i === 4 || i === 12) this.snare(t);
      if (BASS_PAT[i]) this.bass(root * BASS_PAT[i], t, dur * 1.6);
      if (i === 6 || i === 14) this.stab(chord, t, dur * 2);
    }
    if (I >= 3) {
      const notes = [...chord, chord[0] * 2];
      this.pluck(notes[i % 4] * 2, t, dur);
    }
  }
  private env(g: GainNode, t: number, peak: number, attack: number, decay: number) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
  }
  private osc(type: OscillatorType, freq: number, t: number, len: number, bus: AudioNode, peak: number, attack = 0.005, decay?: number) {
    const ctx = this.ctx!;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    this.env(g, t, peak, attack, decay ?? len);
    o.connect(g).connect(bus);
    o.start(t); o.stop(t + attack + (decay ?? len) + 0.05);
    return o;
  }
  private noiseHit(t: number, len: number, bus: AudioNode, peak: number, type: BiquadFilterType, freq: number, q = 1) {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource(); src.buffer = this.noise;
    const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = ctx.createGain(); this.env(g, t, peak, 0.002, len);
    src.connect(f).connect(g).connect(bus);
    src.start(t, Math.random() * 0.5); src.stop(t + len + 0.05);
    return { src, f, g };
  }
  private kick(t: number, bus: AudioNode = this.musicBus, peak = 0.9) {
    const o = this.osc('sine', 150, t, 0.32, bus, peak, 0.002);
    o.frequency.exponentialRampToValueAtTime(42, t + 0.12);
  }
  private snare(t: number, bus: AudioNode = this.musicBus, peak = 0.35) {
    this.noiseHit(t, 0.16, bus, peak, 'bandpass', 1900, 0.8);
    this.osc('triangle', 190, t, 0.08, bus, peak * 0.6);
  }
  private hat(t: number, peak: number, open = false) { this.noiseHit(t, open ? 0.14 : 0.035, this.musicBus, peak, 'highpass', 8200); }
  private bass(freq: number, t: number, len: number) {
    const ctx = this.ctx!;
    const o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    o.type = 'sawtooth'; o.frequency.value = freq;
    f.type = 'lowpass'; f.Q.value = 5; f.frequency.setValueAtTime(900, t); f.frequency.exponentialRampToValueAtTime(180, t + len);
    this.env(g, t, 0.28, 0.005, len);
    o.connect(f).connect(g).connect(this.musicBus); o.start(t); o.stop(t + len + 0.05);
  }
  private pad(chord: number[], t: number, len: number, peak = 0.05) {
    for (const fr of chord) for (const det of [-6, 6]) {
      const o = this.osc('sawtooth', fr, t, len * 0.9, this.musicBus, peak / 2, len * 0.25, len * 0.7);
      o.detune.value = det;
    }
  }
  private stab(chord: number[], t: number, len: number) { for (const fr of chord) this.osc('square', fr, t, len, this.musicBus, 0.035, 0.004, len); }
  private pluck(freq: number, t: number, len: number) { this.osc('triangle', freq, t, len * 2, this.musicBus, 0.06, 0.003, len * 2); }
  private riser(secs: number) {
    const ctx = this.ctx!; const t = ctx.currentTime;
    const { f, g } = this.noiseHit(t, secs, this.sfxBus, 0.25, 'bandpass', 400, 3);
    f.frequency.exponentialRampToValueAtTime(6000, t + secs);
    g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.25, t + secs); g.gain.linearRampToValueAtTime(0, t + secs + 0.05);
  }

  // ---------------------------------------------------------------- effects
  play(name: Sfx) {
    const ctx = this.ensure(); if (!ctx || this._muted) return;
    const t = ctx.currentTime + 0.005, B = this.sfxBus;
    switch (name) {
      case 'whoosh': { const { f } = this.noiseHit(t, 0.38, B, 0.35, 'bandpass', 500, 1.2); f.frequency.exponentialRampToValueAtTime(4500, t + 0.3); break; }
      case 'pop': { const o = this.osc('sine', 520, t, 0.12, B, 0.45); o.frequency.exponentialRampToValueAtTime(1100, t + 0.05); break; }
      case 'tick': this.osc('square', 1800, t, 0.025, B, 0.08); break;
      case 'click': this.osc('triangle', 900, t, 0.04, B, 0.2); break;
      case 'ding': this.osc('sine', 1318.5, t, 0.6, B, 0.3); this.osc('sine', 1975.5, t + 0.07, 0.7, B, 0.22); this.duck(t); break;
      case 'coin': this.osc('square', 988, t, 0.07, B, 0.14); this.osc('square', 1319, t + 0.07, 0.25, B, 0.14); break;
      case 'sparkle': [1568, 2093, 2637, 3136].forEach((f, k) => this.osc('sine', f, t + k * 0.05, 0.25, B, 0.12)); break;
      case 'levelup': [523, 659, 784, 1047, 1319].forEach((f, k) => this.osc('square', f, t + k * 0.075, 0.18, B, 0.12)); this.duck(t, 0.3, 0.6); break;
      case 'rimshot': this.osc('triangle', 220, t, 0.1, B, 0.5); this.osc('triangle', 160, t + 0.17, 0.12, B, 0.5); this.kick(t + 0.17, B, 0.4); this.noiseHit(t + 0.36, 0.7, B, 0.3, 'highpass', 6000); this.duck(t, 0.3, 1); break;
      case 'sad': [392, 370, 349, 330].forEach((f, k) => { const o = this.osc('sawtooth', f, t + k * 0.32, k === 3 ? 0.9 : 0.28, B, 0.12, 0.02); if (k === 3) o.frequency.linearRampToValueAtTime(300, t + 1.9); }); this.duck(t, 0.25, 1.8); break;
      case 'buzzer': this.osc('sawtooth', 110, t, 0.45, B, 0.22); this.osc('square', 116, t, 0.45, B, 0.12); this.duck(t, 0.3, 0.5); break;
      case 'glitch': for (let k = 0; k < 6; k++) this.osc('square', 200 + Math.random() * 1600, t + k * 0.03, 0.025, B, 0.1); break;
      case 'airhorn': for (const f of [466, 415, 554]) { const o = this.osc('sawtooth', f, t, 0.75, B, 0.09, 0.01, 0.75); o.frequency.setValueAtTime(f * 0.97, t + 0.2); o.frequency.setValueAtTime(f, t + 0.3); } this.duck(t, 0.2, 0.9); break;
      case 'slam': this.kick(t, B, 1); this.noiseHit(t, 0.3, B, 0.4, 'lowpass', 900); this.duck(t, 0.2, 0.5); break;
      case 'drop': this.kick(t, B, 1); this.noiseHit(t, 1.2, B, 0.3, 'highpass', 5000); this.osc('sine', 55, t, 0.9, B, 0.5); this.duck(t, 0.2, 0.6); break;
    }
  }
}

export const sound = new SoundEngine();
export type { Sfx };
