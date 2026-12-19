// Rolls a ₹ amount up to its final value.
import gsap from 'gsap';
import { rupees } from './booking-logic.js';

export function roll(el, from, to) {
  const count = { n: from };
  el.textContent = rupees(from);
  gsap.to(count, {
    n: to,
    duration: 1.1,
    ease: 'power2.out',
    onUpdate: () => (el.textContent = rupees(Math.round(count.n / 100) * 100)),
    onComplete: () => (el.textContent = rupees(to)),
  });
}
