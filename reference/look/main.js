import { config } from './config.js';
import { groups, toothName, NOT_SURE } from './teeth.js';
import { createMouth2d } from './mouth2d.js';
import { createBooking } from './booking.js';

const $ = (id) => document.getElementById(id);
const FIRST_TOOTH = 't36'; // lower left first molar, the one the opening points out
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

$('brand').textContent = config.clinicName;
$('tooth-list').append(
  ...groups.map(({ label, teeth }) => {
    const group = document.createElement('optgroup');
    group.label = label;
    group.append(...teeth.map((t) => new Option(t.name, t.id)));
    return group;
  }),
);

const booking = createBooking($('booking'), {
  onBack: () => history.back(),
  onStep: go,
  onChangeTooth: () => go(null),
});

// ---- The chosen tooth. It lives here; a mouth view only shows it, so views can be swapped. ----
let chosen = null;
let mouth = null;

function choose(id, { announce = true, face = false } = {}) {
  chosen = id;
  mouth?.select(id, { face });
  booking.setTooth(id);
  $('tooth-list').value = id === NOT_SURE ? '' : id;
  $('tooth-name').textContent = toothName(id);
  $('tooth-name').classList.toggle('is-chosen', id !== NOT_SURE);
  placeName();
  if (announce) $('announce').textContent = `Chosen: ${toothName(id)}`;
  // On a laptop the mouth stays beside the booking, and the last steps repeat the tooth's name.
  if (step >= 4) booking.show(step, { focus: false });
}

// ---- The name sits beside its tooth, joined by a line. Without a 3D tooth it rests below. ----
function placeName() {
  const name = $('tooth-name');
  const line = $('leader');
  const tooth = chosen !== NOT_SURE && mouth?.point?.();
  if (!tooth || step !== null) {
    name.style.cssText = '';
    line.removeAttribute('d');
    return;
  }
  const area = $('stage').getBoundingClientRect();
  const x = tooth.x - area.left;
  const y = tooth.y - area.top;
  const half = name.offsetWidth / 2;
  const nx = Math.max(half + 12, Math.min(area.width - half - 12, x));
  const ny = mouth.gap() - area.top - name.offsetHeight / 2; // the space between the jaws
  name.style.cssText = `left:${nx}px;top:${ny}px;bottom:auto`;
  line.setAttribute('d', `M${x} ${y}L${nx} ${ny + name.offsetHeight / 2}`);
}

// ---- Moving between the first screen and the booking steps ----
// Each step is a browser history entry, so a phone's own back button works too.
const session = String(Date.now());
let step = null; // null is the first screen
let origin = null; // where the chosen tooth was on the page when booking opened

function show(next) {
  const wasHome = step === null;
  const isHome = next === null;
  if (wasHome && isHome) return;
  document.body.classList.toggle('is-booking', !isHome);
  $('booking').hidden = isHome;
  step = isHome ? null : booking.show(next);
  scrollTo(0, 0);
  placeName();
  if (isHome) $('see-times').focus({ preventScroll: true });
  else if (wasHome) openFromTooth();
}

function go(next) {
  history.pushState({ session, step: next }, '');
  show(next);
}

history.replaceState({ session, step: null }, '');
addEventListener('popstate', (e) => {
  // Entries left over from before a reload have no answers behind them.
  show(e.state?.session === session ? e.state.step : null);
});

// The booking surface opens outwards from the chosen tooth.
function openFromTooth() {
  if (calm || !origin) return;
  const panel = $('booking').getBoundingClientRect();
  const x = origin.x - panel.left;
  const y = origin.y - panel.top;
  const reach = Math.hypot(Math.max(x, panel.width - x), Math.max(y, panel.height - y));
  $('booking').animate(
    { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${reach}px at ${x}px ${y}px)`] },
    { duration: 480, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
  );
}

function openBooking() {
  if (!chosen) choose(FIRST_TOOTH);
  const tooth = $('stage').querySelector('[aria-checked="true"]') ?? $('stage');
  const box = tooth.getBoundingClientRect();
  const at = mouth?.point?.() ?? { x: box.left + box.width / 2, y: box.top + box.height / 2 };
  origin = { x: at.x, y: at.y + scrollY };
  go(0);
}

$('tooth-list').addEventListener('change', (e) => e.target.value && choose(e.target.value, { face: true }));
$('see-times').addEventListener('click', openBooking);
$('book').addEventListener('click', openBooking);
$('not-sure').addEventListener('click', () => {
  choose(NOT_SURE);
  openBooking();
});

// ---- The mouth ----
const pointOutFirstTooth = () => chosen ?? choose(FIRST_TOOTH, { announce: false });
const view = { onChoose: choose, onOpen: pointOutFirstTooth };

function use2d({ opening = false } = {}) {
  mouth?.destroy?.();
  mouth = createMouth2d($('stage'), { ...view, chosen, opening });
  if (!opening) pointOutFirstTooth();
}

// The 3D mouth loads after the words and buttons are on screen.
// Without WebGL, without the model, or on a slow device, the 2D mouth takes over.
async function use3d() {
  try {
    const { createMouth3d } = await import('./mouth3d.js');
    mouth = await createMouth3d($('stage'), { ...view, chosen, opening: !calm, onSlow: use2d, onMove: placeName });
    if (chosen) mouth.select(chosen);
    else if (calm) pointOutFirstTooth();
  } catch (error) {
    console.warn('3D mouth not available, using the 2D one.', error);
    use2d({ opening: !calm });
  }
}

if (new URLSearchParams(location.search).get('view') === '2d') use2d({ opening: !calm });
else requestAnimationFrame(() => setTimeout(use3d));
