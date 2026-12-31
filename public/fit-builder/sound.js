// Your own sound: finds its beat, plays it under the preview and puts it in the video. The file stays on the device.
let ac = null, src = null;
const context = () => ac ||= new (window.AudioContext || window.webkitAudioContext)();
export async function open(blob) {
  const buf = await context().decodeAudioData(await blob.arrayBuffer()); if (buf.duration < 1) throw Error('short'); return {buf, ...hear(buf)};
}
// How strongly something starts, 100 times a second: the jumps in loudness, low tones counted double
function hear(buf) {
  const n = buf.length, rate = buf.sampleRate, hop = Math.round(rate / 100), N = Math.min(Math.floor(n / hop), 100 * 600), L = buf.getChannelData(0), R = buf.numberOfChannels > 1 ? buf.getChannelData(1) : L, a = Math.exp(-2 * Math.PI * 160 / rate), low = new Float32Array(N), all = new Float32Array(N); let y = 0;
  for (let i = 0; i < N; i++) { let p = 0, q = 0; for (let j = i * hop, e = j + hop; j < e; j++) { const v = (L[j] + R[j]) / 2; y = v + (y - v) * a; p += y * y; q += v * v; } low[i] = Math.log1p(1e3 * p / hop); all[i] = Math.log1p(1e3 * q / hop); }
  const on = new Float32Array(N); for (let i = 2; i < N; i++) on[i] = 2 * Math.max(0, low[i] - low[i - 2]) + Math.max(0, all[i] - all[i - 2]);
  return {on, loud: all, seconds: N / 100};
}
// The beat of one part: seconds per beat, and when the first one falls
export function beat(s, from, long = 24) {
  const a = Math.max(0, Math.round((from - 1) * 100)), b = Math.min(s.on.length, a + long * 100), n = b - a; if (n < 300) return null; let mean = 0; for (let i = a; i < b; i++) mean += s.on[i] / n; const v = Float32Array.from(s.on.subarray(a, b), x => x - mean);
  let best = 0, lag = 0; for (let l = 33; l <= 86 && l * 4 < n; l++) { let c = 0; for (const m of [1, 2, 4]) { let q = 0; for (let i = l * m; i < n; i++) q += v[i] * v[i - l * m]; c += q / (n - l * m); } c *= Math.exp(-.5 * (Math.log2(l / 50) / .9) ** 2); if (c > best) { best = c; lag = l; } } // 70 to 180 beats a minute, most sounds sit around 120
  if (!lag) return null; const at = x => { const i = x | 0, f = x - i; return i + 1 < n ? v[i] * (1 - f) + v[i + 1] * f : 0; }; let top = -1e9, P = lag, O = 0;
  for (let p = lag * .97; p <= lag * 1.03; p += .02) for (let o = 0; o < p; o += 1) { let c = 0, k = 0; for (let x = o; x < n; x += p) { c += at(x); k++; } c /= k; if (c > top) { top = c; P = p; O = o; } }
  return {every: P / 100, first: (a + O) / 100};
}
// A good place to start: where the sound gets and stays loud
export function drop(s, long) {
  const n = s.loud.length, w = Math.min(n, Math.round(long * 100)), sum = new Float64Array(n + 1); for (let i = 0; i < n; i++) sum[i + 1] = sum[i] + s.loud[i]; const avg = (a, b) => b > a ? (sum[b] - sum[a]) / (b - a) : 0; let best = -1, at = 0;
  for (let i = 0; i + w <= n; i += 10) { const c = avg(i, i + w) + .6 * Math.max(0, avg(i, Math.min(n, i + 200)) - avg(Math.max(0, i - 200), i)) - i / n * .15; if (c > best) { best = c; at = i; } } return at / 100;
}
export function peaks(s, w) { const o = [], n = s.loud.length; let m = .001; for (let i = 0; i < w; i++) { let q = 0; for (let j = Math.floor(i * n / w); j < Math.max(Math.floor(i * n / w) + 1, (i + 1) * n / w); j++) q = Math.max(q, s.loud[j] || 0); o.push(q); m = Math.max(m, q); } return o.map(v => (v / m) ** 1.6); }

export function hush() { if (src) { try { src.stop(); } catch {} src.disconnect(); src = null; } }
export function wake() { try { context().resume?.(); } catch {} }
// Plays the part of the video, over and over, and tells when it began on performance.now()
export async function sing(buf, start, long, late = 0) {
  hush(); const c = context(); await c.resume?.(); src = c.createBufferSource(); src.buffer = buf; src.loop = true; src.loopStart = Math.min(start, buf.duration - .1); src.loopEnd = Math.min(buf.duration, start + long); src.connect(c.destination); src.start(0, Math.min(buf.duration - .05, start + late)); return performance.now() - late * 1000 + (c.outputLatency || c.baseLatency || 0) * 1000;
}

// The part of the sound under the video as AAC, which TikTok and Instagram take. null when this browser can't write it.
export async function pack(buf, start, long) {
  if (typeof AudioEncoder === 'undefined') return null; const rate = 48000, cfg = {codec: 'mp4a.40.2', sampleRate: rate, numberOfChannels: 2, bitrate: 192000}; if (!(await AudioEncoder.isConfigSupported(cfg).catch(() => ({}))).supported) return null;
  const n = Math.round(long * rate), off = new OfflineAudioContext(2, n, rate), s = off.createBufferSource(), v = off.createGain(); s.buffer = buf; s.connect(v).connect(off.destination); v.gain.setValueAtTime(0, 0); v.gain.linearRampToValueAtTime(1, .015); v.gain.setValueAtTime(1, Math.max(.02, long - .5)); v.gain.linearRampToValueAtTime(0, long); s.start(0, start);
  const out = await off.startRendering(), A = out.getChannelData(0), B = out.getChannelData(1), chunks = []; let bad = null, info = null;
  const enc = new AudioEncoder({output: (c, m) => { const data = new Uint8Array(c.byteLength); c.copyTo(data); if (m?.decoderConfig) info = {...m.decoderConfig, description: m.decoderConfig.description && new Uint8Array(ArrayBuffer.isView(m.decoderConfig.description) ? m.decoderConfig.description.buffer.slice(m.decoderConfig.description.byteOffset, m.decoderConfig.description.byteOffset + m.decoderConfig.description.byteLength) : m.decoderConfig.description)}; chunks.push({data, type: c.type, at: c.timestamp, long: c.duration || 1024 / rate * 1e6}); }, error: e => bad = e});
  enc.configure(cfg); for (let i = 0; i < n; i += 4800) { const k = Math.min(4800, n - i), d = new Float32Array(k * 2); d.set(A.subarray(i, i + k)); d.set(B.subarray(i, i + k), k); const a = new AudioData({format: 'f32-planar', sampleRate: rate, numberOfFrames: k, numberOfChannels: 2, timestamp: Math.round(i / rate * 1e6), data: d}); enc.encode(a); a.close(); }
  await enc.flush(); enc.close(); if (bad || !chunks.length || !info) return null; return {rate, channels: 2, chunks, info};
}
// For browsers that can only record the preview: the sound as a live track
export function tape(buf, start) { const c = context(), d = c.createMediaStreamDestination(), s = c.createBufferSource(); s.buffer = buf; s.connect(d); return {track: d.stream.getAudioTracks()[0], go: () => s.start(0, start), end: () => { try { s.stop(); } catch {} }}; }
