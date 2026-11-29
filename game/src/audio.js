// Ember Clash — audio.js
// SFX + musik sintetis via WebAudio, tanpa file audio.
// AudioContext dibuat malas (setelah interaksi pertama) agar tidak
// diblokir autoplay; semua suara gagal diam-diam bila audio tidak ada.

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.musicOn = false;
    this.musicTimer = null;
    this.step = 0;
  }

  ensure() {
    if (!this.ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AC();
      } catch (e) { this.ctx = null; }
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  }

  tone(freq, dur, type, vol, slideTo) {
    const ctx = this.ensure();
    if (!ctx) return;
    const t0 = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || 'square';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(vol || 0.12, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  noise(dur, vol, filterFreq) {
    const ctx = this.ensure();
    if (!ctx) return;
    const t0 = ctx.currentTime;
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq || 1200;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol || 0.2, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filter).connect(gain).connect(ctx.destination);
    src.start(t0);
  }

  play(name) {
    if (!this.ensure()) return;
    switch (name) {
      case 'hit': this.noise(0.12, 0.25, 900); this.tone(180, 0.12, 'square', 0.14, 60); break;
      case 'heavy': this.noise(0.18, 0.3, 600); this.tone(120, 0.2, 'sawtooth', 0.16, 45); break;
      case 'block': this.tone(520, 0.07, 'triangle', 0.14, 380); this.noise(0.05, 0.1, 3000); break;
      case 'jump': this.tone(280, 0.14, 'sine', 0.1, 560); break;
      case 'fire': this.noise(0.25, 0.18, 2400); this.tone(420, 0.22, 'sawtooth', 0.08, 140); break;
      case 'ko': this.noise(0.5, 0.35, 500); this.tone(90, 0.5, 'sawtooth', 0.2, 30); break;
      case 'round': this.tone(440, 0.1, 'square', 0.12); setTimeout(() => this.tone(660, 0.16, 'square', 0.12), 110); break;
      case 'select': this.tone(660, 0.07, 'square', 0.1); break;
      default: break;
    }
  }

  // Loop chiptune pelan: tangga pentatonik minor, satu nada per langkah.
  startMusic() {
    if (this.musicOn || !this.ensure()) return;
    this.musicOn = true;
    const scale = [220, 261.6, 293.7, 329.6, 392, 440, 523.3];
    const pattern = [0, 2, 4, 3, 4, 5, 4, 2, 0, 2, 4, 6, 5, 4, 3, 2];
    this.musicTimer = setInterval(() => {
      if (!this.ctx) return;
      const n = pattern[this.step % pattern.length];
      this.tone(scale[n], 0.32, 'triangle', 0.05);
      if (this.step % 4 === 0) this.tone(scale[n] / 2, 0.4, 'sine', 0.06);
      this.step += 1;
    }, 340);
  }

  stopMusic() {
    this.musicOn = false;
    if (this.musicTimer) { clearInterval(this.musicTimer); this.musicTimer = null; }
  }
}
