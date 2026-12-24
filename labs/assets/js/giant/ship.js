// The window of the ship: what a visitor sees, holds and hears on the way into Jupiter. The picture is dive-view.js, the
// sound dive-sound.js, and both read dive.js.
import { reduced } from '../kit/stage.js';
import { dive } from './dive-view.js';
import { build, REST } from './dive-sound.js';
import { bands, where, readings, fall, SECONDS } from './dive.js';

const mk = (tag, id, text = '', attrs = {}) => { const e = document.createElement(tag); if (id) e.id = id; e.textContent = text; for (const k in attrs) e.setAttribute(k, attrs[k]); return e; };
/** Seconds into the fall at which a pressure is reached. */
export function timeOf(p, f = fall()) { let a = 0, b = SECONDS; for (let i = 0; i < 30; i++) { const m = (a + b) / 2; if (f.at(m).p < p) a = m; else b = m; } return (a + b) / 2; }

export function board(st, { home }) {
  const still = reduced(), v = dive(st, { share: st.w > 900 ? 0.5 : 0.6, steps: st.w > 900 ? 110 : 80, calm: still }), html = document.documentElement; let box = null, held = null, sound = null, on = false, tick = 0;
  function shown() {                                     // the few things on the glass
    box = mk('div', 'ship', '', { role: 'group', 'aria-label': 'The ship' });
    const dial = mk('p', 'dial'), place = mk('p', 'place', '', { role: 'status' }), gauge = mk('div', 'gauge'), depth = mk('input', 'depth', '', { type: 'range', min: 0, max: SECONDS, step: still ? SECONDS / 7 : 0.1, 'aria-label': 'How deep the ship is', 'aria-orientation': 'vertical' });
    for (const [a, b] of bands) { const i = mk('i'), y = timeOf(Math.max(0.5, a)) / SECONDS, z = timeOf(b) / SECONDS; i.style.top = `${y * 100}%`; i.style.height = `${(z - y) * 100}%`; gauge.append(i); }
    const back = mk('button', 'leave', 'Back to orbit', { type: 'button' }), hear = mk('button', 'hear', 'Hear it', { type: 'button', 'aria-pressed': 'false' });
    gauge.append(depth); box.append(place, dial, gauge, back, hear); document.body.append(box);
    depth.oninput = () => { v.on = false; v.go(+depth.value); words(); }; depth.onchange = () => { v.on = !still; };
    back.onclick = home; hear.onclick = () => { on = !on; if (on && !sound) { st.sound((ctx, s) => { sound = build(ctx, s.out); }); st.mute(false); } else if (on) st.mute(false); if (sound) sound.level(on ? REST : 0); hear.textContent = on ? 'Silence' : 'Hear it'; hear.setAttribute('aria-pressed', String(on)); };
    function words() { const s = v.ship, w = where(s.p); if (place.textContent !== w) place.textContent = w; dial.replaceChildren(...readings(s).map(x => mk('span', '', x))); if (document.activeElement !== depth || v.on) depth.value = String(v.t); depth.setAttribute('aria-valuetext', readings(s)[0]); }
    box.words = words; words(); back.focus({ preventScroll: true });
  }
  const key = e => { if (e.key === 'Escape') { home(); return; } if (e.target.id === 'depth') return; const d = { ArrowLeft: [-0.12, 0], ArrowRight: [0.12, 0], ArrowUp: [0, 0.08], ArrowDown: [0, -0.08] }[e.key]; if (d) { look(v.yaw + d[0], v.pitch + d[1]); e.preventDefault(); } };
  const look = (yaw, pitch) => { v.yaw = yaw; v.pitch = Math.max(-1.2, Math.min(1.2, pitch)); };
  return {
    make: () => v.make(), done: () => v.done(), view: v,
    start() { html.classList.add('inside'); v.on = !still; shown(); addEventListener('keydown', key); },
    hold(p) { held = [p.x, p.y, v.yaw, v.pitch]; },
    turn(p, s) { if (!p.held || !held) return; const k = Math.min(s.w, s.h); look(held[2] - (p.x - held[0]) * s.w / k * 0.8, held[3] - (p.y - held[1]) * s.h / k * 0.8); },
    draw(dt, to) { v.draw(dt, to); if (sound && on) { sound.set(v.ship, Math.min(1, v.t / 6 + (v.on ? 0 : 1))); if (!still) sound.at(v.t); } if ((tick += dt) > 0.2) { tick = 0; box.words(); } },
    stop() { removeEventListener('keydown', key); html.classList.remove('inside'); if (sound) sound.stop(); if (box) box.remove(); v.free(); document.getElementById('into').focus({ preventScroll: true }); },
  };
}
