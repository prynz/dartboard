// iPhone und iPad: Web Audio verstummt mit dem Stummschalter, <audio>-Elemente nicht. Darum läuft
//  1. eine stille Tonspur in Schleife: Sie stuft die Seite als Medienwiedergabe ein, dann sind auch Treffer und Publikum zu hören;
//  2. die Caller-Stimme direkt über ein <audio>-Element, auch falls 1. nicht greift.
export const isIOS = () => /iP(hone|ad|od)/.test(navigator.userAgent) || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;

/** Mono-WAV (16 Bit) aus einem Ausschnitt; gain, weil iOS die Lautstärke von <audio> nicht per Skript ändert. */
export function wav(data, rate, gain = 1) {
  const n = data.length, v = new DataView(new ArrayBuffer(44 + n * 2)), str = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt()));
  str(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); str(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); str(36, 'data'); v.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, data[i] * gain)) * 32767, true);
  return new Blob([v], { type: 'audio/wav' });
}

export class Speaker {
  constructor() {
    const el = loop => { const a = document.createElement('audio'); a.setAttribute('playsinline', ''); a.setAttribute('x-webkit-airplay', 'deny'); a.disableRemotePlayback = true; a.preload = 'auto'; a.loop = loop; return a; };
    this.silence = URL.createObjectURL(wav(new Float32Array(22050), 44100));
    this.bed = el(true); this.voice = el(false); this.bed.src = this.voice.src = this.silence; this.open = false; this.run = 0;
  }
  /** Bei jeder Berührung aufrufen: iOS gibt Elemente nur dann frei. */
  wake(on) {
    if (!on) return this.sleep();
    if (this.bed.paused) this.bed.play().catch(() => {});
    if (!this.open && !this.busy) { this.open = true; this.voice.play().catch(() => { this.open = false; }); }
  }
  sleep() { this.bed.pause(); }
  say(buffer, from, len, gain, done) {
    const r = buffer.sampleRate, run = ++this.run, old = this.url;
    this.url = URL.createObjectURL(wav(buffer.getChannelData(0).subarray(Math.floor(from * r), Math.ceil((from + len) * r)), r, gain));
    this.busy = this.open = true; this.voice.src = this.url; if (old) URL.revokeObjectURL(old);
    const end = () => { if (run === this.run) { this.busy = false; done(); } };
    this.voice.onended = end; this.voice.play().catch(end);
  }
  stop() { this.run++; this.busy = false; this.voice.onended = null; this.voice.pause(); }
}
