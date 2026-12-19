// Rolls a ₹ amount up to its final value. The space it takes is held while it counts,
// so nothing beside it moves.
import { calm } from './dom.js';
import { rupees } from './booking-logic.js';

export function roll(el, from, to, { write = rupees, duration = 1100 } = {}) {
  el.textContent = write(to);
  if (calm) return;
  el.style.minWidth = `${el.offsetWidth}px`;
  const start = performance.now();
  const frame = (now) => {
    const t = Math.min(Math.max(now - start, 0) / duration, 1);
    const amount = from + (to - from) * (1 - (1 - t) ** 3);
    el.textContent = write(t < 1 ? Math.round(amount / 100) * 100 : to);
    if (t < 1) requestAnimationFrame(frame);
    else el.style.minWidth = '';
  };
  frame(start);
}
