// Klänge und Publikum werden live erzeugt (Web Audio). Nur die Caller-Ansagen in caller/ sind Aufnahmen (KI-Stimme, Artlist).
// Die Melodie des Fangesangs ist selbst geschrieben.

const rnd = (a, b) => a + Math.random() * (b - a);

export class Sound {
  constructor(ctx) {
    this.ctx = ctx;
    this.master = ctx.createGain();
    const limit = ctx.createDynamicsCompressor();
    limit.threshold.value = -14; limit.ratio.value = 12;
    this.master.connect(limit).connect(ctx.destination);
    // Hallenklang für alles, was vom Publikum kommt
    this.hall = ctx.createGain();
    const rev = ctx.createConvolver(), wet = ctx.createGain();
    rev.buffer = this.buffer(1.8, (i, n) => (Math.random() * 2 - 1) * (1 - i / n) ** 3, 2);
    wet.gain.value = .5;
    this.hall.connect(this.master); this.hall.connect(rev).connect(wet).connect(this.master);
    this.duck = ctx.createGain(); this.duck.connect(this.hall); // Atmosphäre, wird beim Caller leiser
    this.noise = this.buffer(2, () => Math.random() * 2 - 1);
  }
  buffer(sec, f, ch = 1) {
    const n = Math.floor(sec * this.ctx.sampleRate), b = this.ctx.createBuffer(ch, n, this.ctx.sampleRate);
    for (let c = 0; c < ch; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = f(i, n); }
    return b;
  }
  own(speaker) { this.speaker = speaker; }
  volume(v) { this.vol = v; this.master.gain.setTargetAtTime(v, this.ctx.currentTime, .05); }
  env(t, a, peak, d, out = this.master) {
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d);
    g.connect(out); return g;
  }
  hiss(t, dur, type, f, q, dest) {
    const s = this.ctx.createBufferSource(), b = this.ctx.createBiquadFilter();
    s.buffer = this.noise; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q;
    s.connect(b).connect(dest); s.start(t, Math.random() * 1.5); s.stop(t + dur); return b;
  }
  tone(t, dur, type, f0, f1, dest) {
    const o = this.ctx.createOscillator(); o.type = type;
    o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    o.connect(dest); o.start(t); o.stop(t + dur); return o;
  }

  tap(t = this.ctx.currentTime) { this.tone(t, .03, 'sine', 1500, 1100, this.env(t, .002, .035, .025)); }
  hit(m = 1, t = this.ctx.currentTime) {
    this.tone(t, .1, 'sine', 190, 70, this.env(t, .002, .5, .09));
    this.hiss(t, .06, 'lowpass', 1500, .7, this.env(t, .001, .35, .05));
    if (m > 1) this.tone(t + .02, .22, 'sine', m === 3 ? 1320 : 990, m === 3 ? 1320 : 990, this.env(t + .02, .004, .07, .2));
  }
  miss(t = this.ctx.currentTime) { this.tone(t, .09, 'triangle', 120, 60, this.env(t, .002, .3, .08)); this.hiss(t, .04, 'bandpass', 420, 1, this.env(t, .001, .2, .03)); }

  /** Jubel; level 1 (Applaus) bis 4 (Halle steht kopf). */
  cheer(level, t = this.ctx.currentTime) {
    const dur = 1 + level * 1.1;
    for (const [f, g] of [[600, .28], [1100, .25], [2300, .11]]) this.hiss(t, dur + .2, 'bandpass', f, .8, this.env(t, .18, g * level / 2, dur, this.hall));
    for (let i = 0; i < level * 30; i++) { const s = t + rnd(.05, dur * .9); this.hiss(s, .03, 'bandpass', rnd(900, 1900), 1.4, this.env(s, .001, .28 * (1 - (s - t) / dur / 1.3), .025, this.hall)); }
    if (level > 1) for (let i = 0; i < level * 5; i++) { const s = t + rnd(0, dur * .4); this.voice(s, rnd(.4, 1.1), rnd(170, 380), 1.25, .08); }
    if (level > 2) for (let i = 0; i < level; i++) { const s = t + rnd(.3, dur * .7); this.tone(s, .35, 'sine', rnd(1900, 2300), rnd(2600, 3100), this.env(s, .04, .02, .3, this.hall)); }
  }
  groan(t = this.ctx.currentTime) { for (let i = 0; i < 9; i++) this.voice(t + rnd(0, .12), rnd(.6, .9), rnd(130, 240), .72, .08); }
  /** Eine gesungene Stimme auf „oh“: Sägezahn durch Vokalfilter. */
  voice(t, dur, f, bend, gain, dest = this.hall) {
    const g = this.env(t, .06, gain, dur, dest);
    const src = this.ctx.createGain();
    this.tone(t, dur + .06, 'sawtooth', f, f * bend, src);
    for (const [ff, a] of [[480, 1], [820, .7], [2600, .12]]) {
      const b = this.ctx.createBiquadFilter(), k = this.ctx.createGain();
      b.type = 'bandpass'; b.frequency.value = ff; b.Q.value = 5; k.gain.value = a * 2;
      src.connect(b).connect(k).connect(g);
    }
  }
  chant(t = this.ctx.currentTime, gain = .012) {
    const beat = .46, song = [[0, 1], [4, .5], [2, .5], [7, 1], [4, 1], [9, 1], [7, .5], [2, .5], [0, 2]]; // Halbtöne über C, Schläge
    for (let rep = 0, at = t; rep < 2; rep++) for (const [n, b] of song) {
      for (let i = 0; i < 8; i++) this.voice(at + rnd(0, .05), b * beat * .95, 130.8 * (i % 2 + 1) * 2 ** ((n + rnd(-.18, .18)) / 12), 1, gain);
      if (b >= 1) for (let i = 0; i < 6; i++) { const s = at + rnd(0, .03); this.hiss(s, .03, 'bandpass', rnd(900, 1700), 1.4, this.env(s, .001, gain * 5, .025, this.hall)); }
      at += b * beat;
    }
  }
  /** Stimmengewirr als nahtlose Schleife. */
  crowd() {
    const sr = 16000, L = 7, n = Math.floor(L * sr), out = new Float32Array(n);
    for (let v = 0; v < 12; v++) {
      const f0 = rnd(95, 230), syl = Math.round(rnd(2.4, 4.6) * L) / L, p1 = rnd(0, 6.28), pause = Math.round(rnd(.2, .5) * L) / L, p2 = rnd(0, 6.28);
      let ph = 0, y1 = 0, y2 = 0;
      const F = rnd(420, 900), r = .985, a1 = 2 * r * Math.cos(2 * Math.PI * F / sr), a2 = -r * r;
      for (let i = 0; i < n; i++) {
        const t = i / sr, w = 2 * Math.PI * t;
        ph += f0 * (1 + .06 * Math.sin(w * syl + p1)) / sr; if (ph > 1) ph--;
        const e = Math.max(0, Math.sin(w * syl + p1)) * Math.max(0, Math.sin(w * pause + p2) + .4);
        const y = (ph * 2 - 1 + (Math.random() - .5) * .6) * e * .02 + a1 * y1 + a2 * y2;
        y2 = y1; y1 = y; out[i] += y;
      }
    }
    let peak = 0; for (const x of out) peak = Math.max(peak, Math.abs(x));
    const b = this.ctx.createBuffer(1, n, sr), d = b.getChannelData(0), fade = Math.floor(sr * .05);
    for (let i = 0; i < n; i++) d[i] = out[i] / peak * .5 * Math.min(1, i / fade, (n - i) / fade);
    return b;
  }
  ambience(vol) {
    const now = this.ctx.currentTime;
    if (!vol) { this.amb?.g.gain.setTargetAtTime(0, now, .3); return; }
    if (!this.amb) {
      const g = this.ctx.createGain(), lp = this.ctx.createBiquadFilter(); lp.frequency.value = 1500; g.gain.value = 0;
      this.loop ??= this.crowd();
      // zwei versetzte Schleifen verdecken die Nahtstelle
      for (const [rate, off] of [[1, 0], [.89, 3.3]]) { const s = this.ctx.createBufferSource(); s.buffer = this.loop; s.loop = true; s.playbackRate.value = rate; s.connect(lp); s.start(now, off); }
      lp.connect(g).connect(this.duck); this.amb = { g };
    }
    this.amb.g.gain.setTargetAtTime(vol * .2, now, .6);
  }
  /** Aufgenommene Ansage, Atmosphäre weicht solange zurück. */
  clip(buffer, from = 0, len = buffer.duration) {
    if (this.speaker) { this.speaking(true); this.speaker.say(buffer, from, len, Math.min(1, (this.vol ?? 1) * 1.3), () => this.speaking(false)); return; }
    const s = this.talk = this.ctx.createBufferSource(), g = this.ctx.createGain();
    s.buffer = buffer; g.gain.value = 1.3; s.connect(g).connect(this.master); s.start(0, from, len);
    this.speaking(true); s.onended = () => { if (this.talk === s) { this.talk = null; this.speaking(false); } };
  }
  stopClip() { this.speaker?.stop(); const s = this.talk; this.talk = null; s?.stop(); }
  speaking(on) { this.duck.gain.setTargetAtTime(on ? .35 : 1, this.ctx.currentTime, .15); }
}
