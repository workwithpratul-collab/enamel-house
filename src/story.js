// The owner page. Two screens tell one story, and tooth 36 carries every change between them.
import gsap from 'gsap';
import { createMouth2d, drawTooth, svg } from './mouth2d.js';
import { createStory, keyStep, scenes } from './story-logic.js';
import { setUpSite } from './site.js';
import { setUpMorning, setUpAsk } from './owner-view.js';
import { views, TOOTH } from './story-views.js';
import { roll } from './roll.js';
import { $, calm, h, laptop } from './dom.js';

setUpSite();

// ---- The edge between the two sides gives way where the tooth pushes it ----
// `along` is where the push is, `reach` half its length and `push` its depth.
function bulge(at, along, reach, push, isUpright) {
  const xy = (across, down) => (isUpright ? `${across} ${down}` : `${down} ${across}`);
  const [a, b, c] = [reach, reach * 0.5, reach * 0.55];
  const back = at - Math.sign(push); // overlaps by a pixel, so no hairline shows
  return `M${xy(back, along - a)}C${xy(at, along - b)} ${xy(at + push, along - c)} ${xy(at + push, along)}C${xy(at + push, along + c)} ${xy(at, along + b)} ${xy(back, along + a)}Z`;
}

// ---- The opening: the tooth leans on the edge of the clinic's side ----
{
  const push = svg('path', { class: 'bulge' });
  const bigTooth = drawTooth(TOOTH);
  const place = $('intro-tooth');
  place.append(svg('svg', { viewBox: '-100 -100 200 200', 'aria-hidden': true }, push), bigTooth);
  const state = { p: calm ? 1 : 0 };
  const draw = () => {
    push.setAttribute('d', bulge(0, 0, 96, 58 * state.p, laptop.matches));
    const lean = -34 + 46 * state.p;
    bigTooth.style.transform = `translate${laptop.matches ? 'X' : 'Y'}(${lean}%) rotate(${14 * state.p - 6}deg)`;
  };
  draw();
  laptop.addEventListener('change', draw);
  if (!calm) gsap.to(state, { p: 1, duration: 1.1, delay: 0.15, ease: 'power3.out', onUpdate: draw });
}

// ---- The story ----
const story = createStory();
const frame = $('story-hold');
const hosts = { phone: $('phone'), clinic: $('desk') };
const other = { phone: 'clinic', clinic: 'phone' };
const traveller = $('traveller');
const edge = $('edge');
const UNITS = 50; // the tooth drawing is 50 units wide
const SIZE = 400; // and the travelling one is this many pixels at full size, as in story.css
traveller.append(drawTooth(TOOTH));

$('progress').append(
  ...scenes.map(({ when }, i) =>
    h('li', {}, h('span', { class: 'steps-number' }, String(i + 1)), h('span', { class: 'steps-when' }, when)),
  ),
);

function draw(side, { isNew = false } = {}) {
  const host = hosts[side];
  // The tapped control disappears with its screen, so the keyboard moves on to Next.
  if (host.contains(document.activeElement)) $('next').focus({ preventScroll: true });
  host.replaceChildren(h('div', { class: 'scr' }, ...views[side][story.scene][story.step]()));
  if (!isNew) for (const el of host.querySelectorAll('.is-new')) el.classList.remove('is-new');
}

function tellScene() {
  const { scene, step } = story;
  const { when, line, tell, taps } = scenes[scene];
  const words = step ? taps[step - 1].said : tell;
  $('when').textContent = when;
  $('line').textContent = line;
  $('tell').textContent = words;
  $('says').textContent = step ? words : `Scene ${scene + 1} of ${scenes.length}. ${when}. ${line} ${words}`;
  [...$('progress').children].forEach((li, i) => {
    li.classList.toggle('is-done', i < scene);
    if (i === scene) li.setAttribute('aria-current', 'step');
    else li.removeAttribute('aria-current');
  });
  $('back').setAttribute('aria-disabled', String(story.isFirst));
  $('next').setAttribute('aria-disabled', String(story.isLast));
}

// Where a screen's tooth is right now: its middle, its size and its tilt, inside the frame.
function pose(side) {
  const m = hosts[side].querySelector(`[data-tooth=${TOOTH}]`).getScreenCTM();
  const box = frame.getBoundingClientRect();
  return {
    x: m.e - box.left,
    y: m.f - box.top,
    scale: (Math.hypot(m.a, m.b) * UNITS) / SIZE,
    rotation: (Math.atan2(m.b, m.a) * 180) / Math.PI,
  };
}

let flight = null;

// The story has already moved on one step. The tooth leaves the tapped screen, presses
// through the edge, and only when it lands does the other screen change.
function cross(from) {
  const to = other[from];
  if (calm) {
    draw(from);
    draw(to);
    tellScene();
    return;
  }
  const start = pose(from);
  // Draw the other screen's next state to see where its tooth will be, then put it back.
  const now = [...hosts[to].childNodes];
  draw(to);
  const end = pose(to);
  hosts[to].replaceChildren(...now);
  const heals = story.isLast; // this one changes the tooth itself, so both screens wait for it
  if (!heals) draw(from, { isNew: true });

  const box = frame.getBoundingClientRect();
  const clinic = hosts.clinic.parentElement.getBoundingClientRect();
  const upright = clinic.left > box.left + 1; // the two sides are next to each other
  const [axis, along] = upright ? ['x', 'y'] : ['y', 'x'];
  const middle = upright ? clinic.left - box.left : clinic.top - box.top;
  const way = from === 'phone' ? 1 : -1;
  const half = Math.min(box.width, box.height) * 0.17; // half the tooth at its largest
  const largest = (half * 2.3) / SIZE;
  const press = { push: 0, hold: 1 };
  edge.style.fill = `var(--${from === 'phone' ? 'gum' : 'steel'})`;

  const drawEdge = () => {
    const lead = gsap.getProperty(traveller, axis) + way * half * 1.15 - middle;
    if (press.hold) press.push = Math.max(0, way * lead);
    edge.setAttribute(
      'd',
      bulge(middle, press.hold ? gsap.getProperty(traveller, along) : press.at, half * 2.3, way * press.push, upright),
    );
  };

  traveller.hidden = false;
  gsap.set(traveller, { ...start, xPercent: -50, yPercent: -50 });
  flight = gsap
    .timeline({
      onUpdate: drawEdge,
      onComplete() {
        flight = null;
        traveller.hidden = true;
        edge.removeAttribute('d');
        if (heals) draw(from, { isNew: true });
        draw(to, { isNew: true });
        tellScene();
        arrive(to, heals);
        if (heals) arrive(from, heals);
      },
    })
    .to(traveller, {
      [axis]: middle - way * half * 0.1,
      [along]: (start[along] + end[along]) / 2,
      scale: largest,
      rotation: (start.rotation + end.rotation) / 2 + way * 24,
      duration: 0.75,
      ease: 'power2.out',
    })
    // It breaks through: the edge closes behind it.
    .add(() => {
      press.hold = 0;
      press.at = gsap.getProperty(traveller, along);
    })
    .to(press, { push: 0, duration: 0.45, ease: 'power3.out' })
    .to(traveller, { ...end, scale: end.scale * 1.12, duration: 0.6, ease: 'power2.inOut' }, '<')
    // It lands a touch large and settles into its exact place.
    .to(traveller, { scale: end.scale, duration: 0.24, ease: 'power3.out' });
}

function arrive(side, heals) {
  const host = hosts[side];
  // At the very end the tooth turns from dye to healed first. Its word follows.
  if (heals) {
    for (const part of host.querySelectorAll('.is-healed path')) {
      const paint = part.matches('.groove') ? 'stroke' : 'fill';
      part.animate(
        { [paint]: ['#c4006a', getComputedStyle(part)[paint]] },
        { duration: 700, easing: 'ease-in-out' },
      );
    }
  }
  // The tooth has landed and stays put. Only the words beside it move in.
  const fresh = [...host.querySelectorAll('.is-new')].flatMap((el) =>
    el.querySelector('.one-tooth') ? [...el.children].filter((c) => !c.matches('.one-tooth')) : el,
  );
  const delay = heals ? 0.5 : 0;
  if (fresh.length) gsap.from(fresh, { opacity: 0, y: 14, duration: 0.45, delay, ease: 'power3.out' });
  const sum = host.querySelector('[data-to]');
  if (sum) roll(sum, Number(sum.dataset.from), Number(sum.dataset.to));
}

function move(by) {
  flight?.progress(1);
  if (!(by > 0 ? story.next() : story.back())) return;
  if (by > 0 && story.step) {
    cross(scenes[story.scene].taps[story.step - 1].from);
    return;
  }
  draw('phone');
  draw('clinic');
  tellScene();
}

$('next').addEventListener('click', () => move(1));
$('back').addEventListener('click', () => move(-1));
for (const host of Object.values(hosts)) {
  host.addEventListener('click', (e) => e.target.closest('[data-hot]') && move(1));
}
document.addEventListener('keydown', (e) => {
  const by = keyStep(e);
  const box = frame.getBoundingClientRect();
  const isInView = box.top < innerHeight / 2 && box.bottom > innerHeight / 2;
  const isTyping = e.target.closest?.('input, textarea, select');
  if (!by || !isInView || isTyping || document.querySelector('dialog[open]')) return;
  e.preventDefault();
  move(by);
});
// A resize moves both ends, so a tooth in the air lands at once.
addEventListener('resize', () => flight?.progress(1));

draw('phone');
draw('clinic');
tellScene();

setUpMorning();
setUpAsk();

// ---- Book in the header still works here. Its code loads when it is first needed. ----
let booking = null;
async function openBooking(e) {
  const { left, top, width, height } = e.currentTarget.getBoundingClientRect();
  if (!booking) {
    const { createBooking } = await import('./booking.js');
    const place = $('booking-place');
    booking = createBooking({
      onOpen() {},
      onClose() {},
      onChangeTooth: () => location.assign('./index.html'),
    });
    const mouth = createMouth2d(place, {
      chosen: TOOTH,
      onChoose(id) {
        mouth.select(id);
        booking.setTooth(id);
      },
    });
  }
  booking.open({ tooth: TOOTH }, { x: left + width / 2, y: top + height / 2 });
}
for (const el of document.querySelectorAll('[data-book]')) el.addEventListener('click', openBooking);
