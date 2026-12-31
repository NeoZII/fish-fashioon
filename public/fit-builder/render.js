// Turns the slideshow into an MP4, frame by frame. Runs in the worker, or on the page when a browser has no worker for it.
import {scene, same, length, where} from './scene.js';
import {canvas, forget, RATIOS} from './draw.js';

export const SIZE = {'4:5': [1080, 1350], '9:16': [1080, 1920], '1:1': [1080, 1080], '16:9': [1920, 1080]};
// High, because TikTok and Reels squeeze the video again. 60 frames need more.
export const rateFor = (fps, limit, seconds) => Math.min(fps > 30 ? 24e6 : 16e6, limit ? limit * 8 * .8 / seconds : 1e9);

// The best encoder this browser has: H.264, at the wished speed if it can.
export async function codecFor(size, fps, rate) {
  // Firefox writes H.264 files that other apps refuse, so it uses the recorder instead.
  if (typeof VideoEncoder === 'undefined' || /firefox/i.test(navigator.userAgent)) return null;
  for (const f of fps > 30 ? [60, 30] : [30]) for (const codec of ['avc1.64002a', 'avc1.640028', 'avc1.4d002a', 'avc1.4d0028', 'avc1.42e02a', 'avc1.42e028']) {
    const base = {codec, width: size[0], height: size[1], bitrate: Math.round(rate * (f < fps ? .67 : 1)), framerate: f, avc: {format: 'avc'}, latencyMode: 'quality'};
    for (const q of [{...base, bitrateMode: 'variable'}, base]) try { if ((await VideoEncoder.isConfigSupported(q)).supported) return q; } catch {}
  }
  return null;
}

// need(n): loads the pictures of fit n (-1 is the opening, one past the last fit is the ending) and lets go of the ones before it.
export async function encode({ctx, cfg, sound, need, tell, stopped}) {
  const {st} = ctx, size = SIZE[st.ratio], fps = cfg.framerate, N = Math.round(length(st) * fps), c = canvas(...size), g = c.getContext('2d', {alpha: false}), k = size[0] / RATIOS[st.ratio][0];
  const {Muxer, ArrayBufferTarget} = await import('./mp4-muxer.mjs'), mux = new Muxer({target: new ArrayBufferTarget, video: {codec: 'avc', width: size[0], height: size[1], frameRate: fps}, ...(sound && {audio: {codec: 'aac', numberOfChannels: sound.channels, sampleRate: sound.rate}}), fastStart: 'in-memory', firstTimestampBehavior: 'offset'});
  let bad = null, fit = null, key = 0; const enc = new VideoEncoder({output: (a, b) => { try { mux.addVideoChunk(a, b); } catch (e) { bad = e; } }, error: e => bad = e});
  try {
    enc.configure(cfg); sound?.chunks.forEach((c, n) => mux.addAudioChunkRaw(c.data, c.type, c.at, c.long, n ? undefined : {decoderConfig: sound.info}));
    for (let n = 0; n < N; n++) {
      if (bad) throw bad; if (stopped()) return null; const t = n / fps, f = where(st, t).n; let first = false;
      if (f !== fit) { await need(f); fit = f; first = true; }
      if (first || !same(t, n ? (n - 1) / fps : -1, st)) scene(g, t, k, ctx);
      const v = new VideoFrame(c, {timestamp: Math.round(n * 1e6 / fps), duration: Math.round(1e6 / fps)}); if (first || n - key >= fps * 2) key = n;
      try { enc.encode(v, {keyFrame: key === n}); } finally { v.close(); }
      if (n % 6 === 0) tell(n / N);
      if (n % 4 === 0 || enc.encodeQueueSize > 8) do await new Promise(r => setTimeout(r)); while (enc.encodeQueueSize > 8 && !bad && !stopped());
    }
    await enc.flush(); if (bad) throw bad; mux.finalize(); return mux.target.buffer;
  } finally {
    if (enc.state !== 'closed') enc.close(); for (const o of ctx.shots.values()) o.width = o.height = 0; ctx.shots.clear(); if (ctx.strip) ctx.strip.width = ctx.strip.height = 0; forget(); c.width = c.height = 0;
  }
}
