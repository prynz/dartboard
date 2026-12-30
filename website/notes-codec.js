// Kommentare <-> Link. Alles steht hinter dem # und wird daher an keinen Server geschickt.
// Links kommen von Fremden: decode prüft jedes Feld und verwirft, was nicht passt.
export const KINDS = ['pin', 'arrow', 'box', 'mark'];
const MAX = { notes: 200, replies: 40, text: 1500, name: 40, pts: 60, path: 40, link: 400000 };
const str = (v, n) => typeof v === 'string' ? v.replace(/[\u0000-\u0008\u000b-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, '').slice(0, n) : '';
const num = (v, a, b) => Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : null;
const id = v => typeof v === 'string' && /^[a-z0-9]{4,12}$/.test(v) ? v : null;
const word = v => typeof v === 'string' && /^[\w-]{0,40}$/.test(v) ? v : '';
const r3 = v => Math.round(v * 1000);

const pack = n => [n.id, n.name, n.at, n.upd, KINDS.indexOf(n.kind), n.key, [n.scr.look, n.scr.view, n.scr.sub || '', n.scr.mode], n.path, n.pts.map(r3), n.far.map(r3), n.text, n.done ? 1 : 0, n.replies.map(r => [r.id, r.name, r.at, r.text])];
function unpack(a) {
  if (!Array.isArray(a)) return null;
  const s = Array.isArray(a[6]) ? a[6] : [], pts = l => Array.isArray(l) && l.length >= 2 && l.length <= MAX.pts * 2 && l.length % 2 === 0 ? l.map(v => num(v, -5e4, 5e4)) : null;
  const n = { id: id(a[0]), name: str(a[1], MAX.name), at: num(a[2], 0, 4e12), upd: num(a[3], 0, 4e12), kind: KINDS[a[4]], key: word(a[5]), scr: { look: word(s[0]), view: word(s[1]), sub: word(s[2]), mode: word(s[3]) },
    path: Array.isArray(a[7]) ? a[7].slice(0, MAX.path).map(v => num(v, 0, 999) | 0) : [], pts: pts(a[8]), far: pts(a[9]), text: str(a[10], MAX.text), done: a[11] === 1,
    replies: (Array.isArray(a[12]) ? a[12] : []).slice(0, MAX.replies).map(r => Array.isArray(r) && id(r[0]) ? { id: r[0], name: str(r[1], MAX.name), at: num(r[2], 0, 4e12) ?? 0, text: str(r[3], MAX.text) } : null).filter(Boolean) };
  if (!n.id || !n.kind || n.at === null || n.upd === null || !n.pts || !n.far || n.pts.includes(null) || n.far.includes(null) || n.pts.length !== n.far.length) return null;
  if (n.kind !== 'pin' && n.pts.length < 4) return null;
  n.pts = n.pts.map(v => v / 1000); n.far = n.far.map(v => v / 1000);
  return n;
}
const b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const un64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt());
const pipe = async (u, T) => new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new T('deflate-raw'))).arrayBuffer());

export async function encode(list) {
  const raw = new TextEncoder().encode(JSON.stringify([1, list.map(pack)]));
  try { return 'z' + b64(await pipe(raw, CompressionStream)); } catch { return 'j' + b64(raw); } // ältere iPhones ohne Kompression
}
/** Liste gültiger Kommentare; leere Liste, wenn der Link beschädigt ist. */
export async function decode(s) {
  try {
    if (typeof s !== 'string' || s.length > MAX.link) return [];
    let u = un64(s.slice(1)); if (s[0] === 'z') u = await pipe(u, DecompressionStream); else if (s[0] !== 'j') return [];
    if (u.length > 4e6) return [];
    const o = JSON.parse(new TextDecoder().decode(u)); if (o?.[0] !== 1 || !Array.isArray(o[1])) return [];
    return o[1].slice(0, MAX.notes).map(unpack).filter(Boolean);
  } catch { return []; }
}
/** Führt zwei Listen zusammen: gleiche Kommentare einmal, der neuere Stand gewinnt, Antworten von beiden. gone = hier gelöschte. */
export function merge(a, b, gone = []) {
  const m = new Map(a.map(n => [n.id, n]));
  for (const n of b) {
    if (gone.includes(n.id)) continue;
    const o = m.get(n.id); if (!o) { m.set(n.id, n); continue; }
    const re = new Map([...o.replies, ...n.replies].map(r => [r.id, r]));
    m.set(n.id, { ...(n.upd > o.upd ? n : o), replies: [...re.values()].sort((x, y) => x.at - y.at).slice(0, MAX.replies) });
  }
  return [...m.values()].sort((x, y) => x.at - y.at);
}
/** Vereinfacht eine Freihandlinie [x,y,x,y…] (Douglas-Peucker), bis sie kurz genug für den Link ist. */
export function thin(p, tol = 1.5) {
  const pt = i => [p[i * 2], p[i * 2 + 1]], n = p.length / 2, keep = new Set([0, n - 1]);
  const go = (a, b) => { const [x, y] = pt(a), [X, Y] = pt(b), L = Math.hypot(X - x, Y - y) || 1; let far = 0, k = -1;
    for (let i = a + 1; i < b; i++) { const [u, v] = pt(i), d = X === x && Y === y ? Math.hypot(u - x, v - y) : Math.abs((X - x) * (y - v) - (x - u) * (Y - y)) / L; if (d > far) { far = d; k = i; } }
    if (far > tol) { keep.add(k); go(a, k); go(k, b); } };
  go(0, n - 1); const out = [...keep].sort((a, b) => a - b).flatMap(pt);
  return out.length > MAX.pts * 2 ? thin(p, tol * 1.6) : out;
}
