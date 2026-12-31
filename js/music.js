(() => {
  /*
   * "Auld Lang Syne" (traditional, public domain), synthesised live with Web Audio,
   * so there is no audio file to load or license.
   * Notes are [midi, beats]; the tune starts with a one-beat pickup. Chords are one per half bar.
   */
  const VERSE = [
    [60, 1], [65, 1.5], [65, .5], [65, 1], [69, 1], [67, 1.5], [65, .5], [67, 1], [69, 1],
    [65, 1.5], [65, .5], [69, 1], [72, 1], [74, 3], [74, 1],
    [72, 1.5], [69, .5], [69, 1], [65, 1], [67, 1.5], [65, .5], [67, 1], [69, 1],
    [65, 1.5], [62, .5], [62, 1], [60, 1], [65, 3],
  ];
  const CHORUS = [
    [74, 1], [72, 1.5], [69, .5], [69, 1], [65, 1], [67, 1.5], [65, .5], [67, 1], [74, 1],
    [72, 1.5], [69, .5], [69, 1], [72, 1], [74, 3], [77, 1],
    [72, 1.5], [69, .5], [69, 1], [65, 1], [67, 1.5], [65, .5], [67, 1], [69, 1],
    [65, 1.5], [62, .5], [62, 1], [60, 1], [65, 3],
  ];
  const F = [53, 57, 60], C = [48, 55, 58], Bb = [50, 53, 58], Dm = [50, 57, 62];
  const CHORDS = [F, F, C, C, F, F, Bb, Bb, F, Dm, C, C, Bb, C, F, F];
  const PHRASE_BEATS = 32;

  const STYLES = {
    countdown:   { bpm: 72,  lead: 0.16, pad: 0.05,  sparkle: false, drums: false },
    celebration: { bpm: 112, lead: 0.2,  pad: 0.045, sparkle: true,  drums: true },
  };
  const LOOKAHEAD = 1.6; // seconds; background tabs only wake timers about once a second

  const frequency = (midi) => 440 * 2 ** ((midi - 69) / 12);

  class Music {
    constructor() {
      this.style = "countdown";
      this.playing = false;
      this.context = null;
    }

    /** Must first be called from a click, which is also what browsers require. */
    async toggle() {
      this.playing = !this.playing;
      if (!this.context) this.setUp();
      const { context, master } = this;
      if (this.playing) {
        await context.resume();
        if (!this.bus) this.perform();
      }
      master.gain.cancelScheduledValues(context.currentTime);
      master.gain.setTargetAtTime(this.playing ? 0.8 : 0, context.currentTime, 0.12);
      clearTimeout(this.sleep);
      if (!this.playing) this.sleep = setTimeout(() => context.suspend(), 800);
      return this.playing;
    }

    setStyle(style) {
      if (this.style === style) return;
      this.style = style;
      if (this.bus) this.perform();
    }

    setUp() {
      const context = (this.context = new (window.AudioContext || window.webkitAudioContext)());
      const limiter = context.createDynamicsCompressor();
      this.master = context.createGain();
      this.master.gain.value = 0;
      this.master.connect(limiter).connect(context.destination);

      const seconds = 2.6, length = context.sampleRate * seconds;
      const impulse = context.createBuffer(2, length, context.sampleRate);
      for (let channel = 0; channel < 2; channel++) {
        const data = impulse.getChannelData(channel);
        for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length) ** 3;
      }
      this.reverb = context.createConvolver();
      this.reverb.buffer = impulse;
      const wet = context.createGain();
      wet.gain.value = 0.35;
      this.reverb.connect(wet).connect(this.master);

      this.noise = context.createBuffer(1, context.sampleRate * 0.3, context.sampleRate);
      const hiss = this.noise.getChannelData(0);
      for (let i = 0; i < hiss.length; i++) hiss[i] = Math.random() * 2 - 1;
    }

    /** Starts the tune from the top in the current style, fading out whatever was playing. */
    perform() {
      const { context } = this;
      if (this.bus) {
        const old = this.bus;
        old.gain.setTargetAtTime(0, context.currentTime, 0.15);
        setTimeout(() => old.disconnect(), 4000);
      }
      this.bus = context.createGain();
      this.bus.connect(this.master);
      this.bus.connect(this.reverb);
      this.phrase = 0;
      this.phraseStart = context.currentTime + 0.15;
      clearInterval(this.timer);
      this.timer = setInterval(() => this.schedule(), 400);
      this.schedule();
    }

    schedule() {
      while (this.phraseStart < this.context.currentTime + LOOKAHEAD) {
        const beat = 60 / STYLES[this.style].bpm;
        this.playPhrase(this.phrase % 2 ? CHORUS : VERSE, this.phraseStart, beat);
        this.phraseStart += PHRASE_BEATS * beat;
        this.phrase++;
      }
    }

    playPhrase(melody, start, beat) {
      const style = STYLES[this.style];
      let at = start;
      for (const [midi, beats] of melody) {
        this.bell(midi + 12, at, beats * beat + 0.9, style.lead);
        if (style.sparkle) this.bell(midi, at, beats * beat + 0.4, style.lead * 0.5);
        at += beats * beat;
      }
      const firstBar = start + beat;
      CHORDS.forEach((chord, i) => {
        const time = firstBar + i * 2 * beat;
        chord.forEach((midi) => this.tone("sawtooth", midi, time, beat * 2.1, style.pad, { attack: 0.18, cutoff: 900 }));
        this.tone("triangle", chord[0] - 12, time, beat * 1.8, 0.16, { attack: 0.02, cutoff: 500 });
        if (style.sparkle) {
          for (let n = 0; n < 4; n++) this.bell(chord[n % 3] + 24, time + (n * beat) / 2, 0.5, 0.035);
        }
        if (style.drums) {
          this.kick(time);
          this.shaker(time + beat, 0.12);
          this.shaker(time + beat * 0.5, 0.04);
          this.shaker(time + beat * 1.5, 0.04);
        }
      });
    }

    tone(type, midi, time, duration, volume, { attack = 0.01, cutoff } = {}) {
      const { context } = this;
      const oscillator = context.createOscillator();
      const envelope = context.createGain();
      oscillator.type = type;
      oscillator.frequency.value = frequency(midi);
      envelope.gain.setValueAtTime(0, time);
      envelope.gain.linearRampToValueAtTime(volume, time + attack);
      envelope.gain.setValueAtTime(volume, time + duration * 0.6);
      envelope.gain.linearRampToValueAtTime(0, time + duration);
      const filter = context.createBiquadFilter();
      filter.frequency.value = cutoff || 8000;
      oscillator.connect(filter).connect(envelope).connect(this.bus);
      oscillator.start(time);
      oscillator.stop(time + duration + 0.05);
    }

    bell(midi, time, duration, volume) {
      for (const [ratio, level, length] of [[1, 1, 1], [2, 0.32, 0.6], [4.02, 0.12, 0.25]]) {
        const { context } = this;
        const oscillator = context.createOscillator();
        const envelope = context.createGain();
        const end = time + Math.max(0.15, duration * length);
        oscillator.frequency.value = frequency(midi) * ratio;
        envelope.gain.setValueAtTime(0, time);
        envelope.gain.linearRampToValueAtTime(volume * level, time + 0.008);
        envelope.gain.exponentialRampToValueAtTime(0.0001, end);
        oscillator.connect(envelope).connect(this.bus);
        oscillator.start(time);
        oscillator.stop(end);
      }
    }

    kick(time) {
      const { context } = this;
      const oscillator = context.createOscillator();
      const envelope = context.createGain();
      oscillator.frequency.setValueAtTime(120, time);
      oscillator.frequency.exponentialRampToValueAtTime(42, time + 0.12);
      envelope.gain.setValueAtTime(0.4, time);
      envelope.gain.exponentialRampToValueAtTime(0.001, time + 0.28);
      oscillator.connect(envelope).connect(this.bus);
      oscillator.start(time);
      oscillator.stop(time + 0.3);
    }

    shaker(time, volume) {
      const { context } = this;
      const source = context.createBufferSource();
      const filter = context.createBiquadFilter();
      const envelope = context.createGain();
      source.buffer = this.noise;
      filter.type = "highpass";
      filter.frequency.value = 5000;
      envelope.gain.setValueAtTime(volume, time);
      envelope.gain.exponentialRampToValueAtTime(0.001, time + 0.12);
      source.connect(filter).connect(envelope).connect(this.bus);
      source.start(time);
      source.stop(time + 0.15);
    }
  }

  NYE.Music = Music;
})();
