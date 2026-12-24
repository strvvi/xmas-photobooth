// Web Audio API synthesized SFX & Warm Lo-Fi Christmas Electric Piano BGM
// Also supports dropping a custom ./assets/bgm.mp3 file automatically!
class BoothAudio {
  constructor() {
    this.ctx = null;
    this.sfxEnabled = true;
    this.bgmEnabled = false;
    this.bgmTimer = null;
    this.bgmStep = 0;
    this.customAudio = null;
    this.hasCustomMp3 = false;
    this.checkCustomMp3();
  }

  async checkCustomMp3() {
    try {
      const res = await fetch('./assets/bgm.mp3', { method: 'HEAD' });
      if (res.ok) {
        this.hasCustomMp3 = true;
        this.customAudio = new Audio('./assets/bgm.mp3');
        this.customAudio.loop = true;
        this.customAudio.volume = 0.38;
      }
    } catch {
      this.hasCustomMp3 = false;
    }
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setSfxEnabled(val) {
    this.sfxEnabled = val;
  }

  playPop(freq = 560) {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.45, now + 0.06);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  playEnvelopeOpen() {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Soft paper unfold + warm sparkle chord
    [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = f;
      g.gain.setValueAtTime(0.001, now + idx * 0.065);
      g.gain.linearRampToValueAtTime(0.055, now + idx * 0.065 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0004, now + idx * 0.065 + 0.75);
      osc.connect(g).connect(ctx.destination);
      osc.start(now + idx * 0.065);
      osc.stop(now + idx * 0.065 + 0.78);
    });
  }

  playCurtainSwish() {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const dur = 0.85;
    const bufferSize = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      data[i] = (lastOut + 0.04 * white) / 1.04;
      lastOut = data[i];
      data[i] *= 2.8;
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(320, now);
    filter.frequency.exponentialRampToValueAtTime(1100, now + 0.35);
    filter.frequency.exponentialRampToValueAtTime(420, now + dur);
    filter.Q.value = 1.6;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.24, now + 0.18);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    src.connect(filter).connect(gain).connect(ctx.destination);
    src.start(now);

    [880, 1108.7, 1318.5].forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = f;
      g.gain.setValueAtTime(0.03, now + idx * 0.07);
      g.gain.exponentialRampToValueAtTime(0.0005, now + idx * 0.07 + 0.35);
      osc.connect(g).connect(ctx.destination);
      osc.start(now + idx * 0.07);
      osc.stop(now + idx * 0.07 + 0.36);
    });
  }

  playCountdownBeep(isFinal = false) {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(isFinal ? 1046.5 : 659.25, now);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (isFinal ? 0.22 : 0.12));
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + (isFinal ? 0.24 : 0.14));
  }

  playShutter() {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const len = Math.floor(ctx.sampleRate * 0.09);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const env = Math.exp(-i / (ctx.sampleRate * 0.015));
      ch[i] = (Math.random() * 2 - 1) * env;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buf;

    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 900;

    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.32, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.09);

    noise.connect(hp).connect(ng).connect(ctx.destination);
    noise.start(now);

    const osc = ctx.createOscillator();
    const og = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(180, now + 0.035);
    osc.frequency.exponentialRampToValueAtTime(55, now + 0.075);
    og.gain.setValueAtTime(0.14, now + 0.035);
    og.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.connect(og).connect(ctx.destination);
    osc.start(now + 0.035);
    osc.stop(now + 0.085);
  }

  playPrinterWhir(durationMs = 2800) {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const dur = durationMs / 1000;

    const osc = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.value = 115;
    lfo.type = 'sine';
    lfo.frequency.value = 14;
    lfoGain.gain.value = 18;
    lfo.connect(lfoGain).connect(osc.frequency);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 420;

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.06, now + 0.15);
    gain.gain.setValueAtTime(0.055, now + dur - 0.25);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    osc.connect(lp).connect(gain).connect(ctx.destination);
    osc.start(now);
    lfo.start(now);
    osc.stop(now + dur + 0.02);
    lfo.stop(now + dur + 0.02);

    const ding = ctx.createOscillator();
    const dg = ctx.createGain();
    ding.type = 'sine';
    ding.frequency.value = 1318.5;
    dg.gain.setValueAtTime(0.09, now + dur);
    dg.gain.exponentialRampToValueAtTime(0.0005, now + dur + 0.6);
    ding.connect(dg).connect(ctx.destination);
    ding.start(now + dur);
    ding.stop(now + dur + 0.62);
  }

  toggleBGM() {
    this.bgmEnabled = !this.bgmEnabled;
    if (this.bgmEnabled) {
      if (this.hasCustomMp3 && this.customAudio) {
        this.customAudio.play().catch(() => {});
      } else {
        this.ensureContext();
        this.startWarmPianoBGM();
      }
    } else {
      this.stopBGM();
    }
    return this.bgmEnabled;
  }

  // Warm Lo-Fi Christmas Electric Piano + Celesta Chords
  playPianoNote(ctx, freq, now, vol = 0.055, dur = 1.4) {
    const osc = ctx.createOscillator();
    const harm = ctx.createOscillator();
    const lp = ctx.createBiquadFilter();
    const g = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.value = freq;
    harm.type = 'sine';
    harm.frequency.value = freq * 2;

    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(1900, now);
    lp.frequency.exponentialRampToValueAtTime(520, now + dur);

    g.gain.setValueAtTime(0.0008, now);
    g.gain.linearRampToValueAtTime(vol, now + 0.025);
    g.gain.exponentialRampToValueAtTime(0.0004, now + dur);

    const hg = ctx.createGain();
    hg.gain.value = 0.25;

    osc.connect(lp);
    harm.connect(hg).connect(lp);
    lp.connect(g).connect(ctx.destination);

    osc.start(now);
    harm.start(now);
    osc.stop(now + dur + 0.05);
    harm.stop(now + dur + 0.05);
  }

  startWarmPianoBGM() {
    this.stopBGM();
    // Cozy jazz-holiday progression (Cmaj7 -> Am7 -> Dm7 -> G7) with warm festive melody
    const steps = [
      // Bar 1: Cmaj7
      { melody: 659.25, chord: [261.63, 329.63, 392.0, 493.88], beats: 1.5 },
      { melody: 659.25, chord: null, beats: 0.5 },
      { melody: 587.33, chord: null, beats: 1.0 },
      { melody: 523.25, chord: null, beats: 1.0 },
      // Bar 2: Am7
      { melody: 587.33, chord: [220.0, 261.63, 329.63, 392.0], beats: 1.5 },
      { melody: 659.25, chord: null, beats: 0.5 },
      { melody: 587.33, chord: null, beats: 1.0 },
      { melody: 440.0, chord: null, beats: 1.0 },
      // Bar 3: Dm7
      { melody: 523.25, chord: [293.66, 349.23, 440.0, 523.25], beats: 1.5 },
      { melody: 587.33, chord: null, beats: 0.5 },
      { melody: 659.25, chord: null, beats: 1.0 },
      { melody: 587.33, chord: null, beats: 1.0 },
      // Bar 4: G9sus4 -> G7
      { melody: 523.25, chord: [196.0, 293.66, 349.23, 493.88], beats: 2.0 },
      { melody: 493.88, chord: null, beats: 1.0 },
      { melody: 392.0, chord: null, beats: 1.0 },
    ];
    this.bgmStep = 0;

    const tick = () => {
      if (!this.bgmEnabled) return;
      const ctx = this.ensureContext();
      if (!ctx) return;

      const step = steps[this.bgmStep % steps.length];
      this.bgmStep++;
      const now = ctx.currentTime;

      if (step.chord) {
        step.chord.forEach((f, i) => {
          this.playPianoNote(ctx, f, now + i * 0.035, 0.024, 2.2);
        });
      }
      if (step.melody) {
        this.playPianoNote(ctx, step.melody, now, 0.052, 1.15);
      }

      this.bgmTimer = setTimeout(tick, step.beats * 480);
    };

    tick();
  }

  stopBGM() {
    if (this.bgmTimer) {
      clearTimeout(this.bgmTimer);
      this.bgmTimer = null;
    }
    if (this.customAudio) {
      this.customAudio.pause();
    }
  }
}

export const boothAudio = new BoothAudio();
