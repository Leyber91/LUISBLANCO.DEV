// A clip to send: what is on screen, with its music, its word and its seal, recorded by the browser on this machine.
const TYPES = ['video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
export const type = () => (typeof MediaRecorder === 'undefined' || !HTMLCanvasElement.prototype.captureStream ? null : TYPES.find(t => MediaRecorder.isTypeSupported(t)) || null);

/** The size of the clip: the shape of the window, its short side at most 1080 and both sides even, as video coders need. */
export function shape(w, h) { const k = Math.min(1080 / Math.min(w, h), 1920 / Math.max(w, h)); return [w, h].map(v => 2 * Math.round(v * k / 2)); }

/** Starts a recording. draw() must be called after each frame is painted. Returns null where the browser cannot record. */
export function clip({ canvas, sound, seconds = 12, mark, done, tick }) {
  const mime = type(); if (!mime) return null;
  const c = document.createElement('canvas'); [c.width, c.height] = shape(canvas.width, canvas.height);
  const x = c.getContext('2d', { alpha: false }), stream = c.captureStream(30), parts = []; let stopped = false;
  if (sound) for (const t of sound.stream.getAudioTracks()) stream.addTrack(t);
  const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 14e6 }), t0 = performance.now();
  rec.ondataavailable = e => { if (e.data.size) parts.push(e.data); };
  rec.onstop = () => { stream.getVideoTracks().forEach(t => t.stop()); done(parts.length ? new Blob(parts, { type: mime.split(';')[0] }) : null, mime.includes('mp4') ? 'mp4' : 'webm'); };
  rec.start(1000);
  const stop = () => { if (!stopped) { stopped = true; rec.stop(); } };
  return { stop, draw() {
    if (stopped) return;
    const s = (performance.now() - t0) / 1000; x.drawImage(canvas, 0, 0, c.width, c.height); mark(x, c.width, c.height, s); tick(Math.min(1, s / seconds)); if (s >= seconds) stop();
  } };
}
