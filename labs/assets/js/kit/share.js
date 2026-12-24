// A picture to send: what the window shows, with a few words set on it, made by the browser on this machine. Nothing is
// uploaded. The visitor sees the picture first and then sends it, saves it or copies its link.

/** The shape of the window, its short side at most 1080 and both sides even, as phones and video coders want. */
export function shape(w, h) { const k = Math.min(1080 / Math.min(w, h), 1920 / Math.max(w, h)); return [w, h].map(v => 2 * Math.round(v * k / 2)); }

/** Lines no wider than `width`. measure(text) gives a width; a word wider than the line stands alone on its own. */
export function wrapped(text, width, measure) {
  const out = []; let line = '';
  for (const word of text.split(/\s+/).filter(Boolean)) { const next = line ? `${line} ${word}` : word; if (line && measure(next) > width) { out.push(line); line = word; } else line = next; }
  return line ? [...out, line] : out;
}

/** Call it in the frame that drew `canvas`: a graphics card's canvas is empty a moment later. name: set large. words: the lines under it. foot: where it is from. */
export function picture({ canvas, name, words = [], foot = '' }) {
  const c = document.createElement('canvas'); [c.width, c.height] = shape(canvas.width, canvas.height);
  const x = c.getContext('2d', { alpha: false }), w = c.width, h = c.height, m = Math.min(w, h), pad = m * 0.06, small = m * 0.026, step = small * 1.5, face = px => `400 ${px}px "IBM Plex Mono", monospace`;
  x.drawImage(canvas, 0, 0, w, h);
  let big = m * 0.1; const title = () => { x.font = `400 ${big}px Fraunces, Georgia, serif`; return x.measureText(name).width; };
  while (title() > w - 2 * pad && big > m * 0.04) big *= 0.94;
  x.font = face(small); const room = Math.min(w - 2 * pad, m * 0.9), lines = words.flatMap(t => wrapped(t, room, s => x.measureText(s).width));
  const top = h - pad - step * (lines.length + 1.6), dark = x.createLinearGradient(0, top - big * 2.4, 0, h);
  dark.addColorStop(0, 'rgba(6,8,13,0)'); dark.addColorStop(0.5, 'rgba(6,8,13,.55)'); dark.addColorStop(1, 'rgba(6,8,13,.78)');
  x.fillStyle = dark; x.fillRect(0, top - big * 2.4, w, h);
  x.textBaseline = 'alphabetic'; x.fillStyle = '#EAF0FB'; title(); x.fillText(name, pad, top - small * 0.6);
  x.font = face(small); lines.forEach((t, i) => x.fillText(t, pad, top + step * (i + 0.7)));
  x.fillStyle = '#9FB3D6'; x.fillText(foot, pad, h - pad);
  return new Promise(done => c.toBlob(done, 'image/jpeg', 0.92));
}

/** The box that shows the picture. open({ blob, file, title, link }). It makes itself once. */
export function sendBox() {
  const mk = (tag, cls, text, attrs = {}) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); return e; };
  const box = mk('dialog', 'st-send', '', { 'aria-label': 'The picture to send' }), img = mk('img'), row = mk('div', 'st-send-row');
  const [send, save, copy, close] = ['Send it', 'Save the picture', 'Copy the link', 'Close'].map(t => mk('button', 'st-mark', t, { type: 'button' }));
  row.append(send, save, copy, close); box.append(img, row); document.body.append(box);
  let now = null;
  const told = (b, text) => { const was = b.dataset.was ||= b.textContent; b.textContent = text; setTimeout(() => { b.textContent = was; }, 1800); };
  box.addEventListener('close', () => { if (now) URL.revokeObjectURL(now.url); now = null; img.removeAttribute('src'); });
  box.addEventListener('click', e => { if (e.target === box) box.close(); });
  close.onclick = () => box.close();
  send.onclick = () => navigator.share({ files: [now.file], title: now.title, text: `${now.title} ${now.link}` }).catch(() => {});
  save.onclick = () => { const a = mk('a'); a.href = now.url; a.download = now.file.name; a.click(); told(save, 'Saved'); };
  copy.onclick = async () => { try { await navigator.clipboard.writeText(now.link); told(copy, 'Copied'); } catch { told(copy, 'The browser refused'); } };
  return { open({ blob, file, title, link }) {
    const f = new File([blob], file, { type: blob.type }); now = { file: f, url: URL.createObjectURL(blob), title, link };
    img.src = now.url; img.alt = title; send.hidden = !(navigator.canShare && navigator.canShare({ files: [f] })); box.showModal();
  } };
}
