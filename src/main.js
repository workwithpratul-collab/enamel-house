// Runs on every page. The homepage has the mouth and a treatment stage; a
// treatment page has only its own scene. Both share one canvas.
import { groups, toothName, NOT_SURE } from './teeth.js';
import { scenes } from './treatments.js';
import { createMouth2d } from './mouth2d.js';
import { createTreatments2d } from './treatments2d.js';
import { createTreatmentStage } from './treatment-stage.js';
import { createBooking } from './booking.js';
import { createPlaces } from './places.js';
import { dropCarried, readCarried, withCarried } from './carry.js';
import { setUpSite } from './site.js';
import { setUpPrices, setUpVisit, setUpWorries } from './home.js';
import { $, calm, h, laptop } from './dom.js';

const FIRST_TOOTH = 't36'; // lower left first molar, the one the opening points out
const asked = new URLSearchParams(location.search).get('view'); // ?view=2d or ?view=3d
const rig = $('rig'); // only the homepage has a mouth
const stageSection = document.querySelector('[data-scene]');
const pageTreatment = rig ? '' : scenes[stageSection.dataset.scene].name;

setUpSite();
const carried = readCarried(location.search);
dropCarried();

// ---- The chosen tooth. It lives here; a mouth view only shows it, so views can be swapped. ----
let chosen = null;
let picked = carried.tooth; // only a tooth the visitor chose goes along to the next page
let mouth = null;

function choose(id, { announce = true, face = false } = {}) {
  chosen = id;
  hovered = null;
  mouth?.select(id, { face });
  $('tooth-list').value = id === NOT_SURE ? '' : id;
  $('tooth-name').textContent = toothName(id);
  placeName();
  if (announce) $('announce').textContent = `Chosen: ${toothName(id)}`;
  booking.setTooth(id);
  if (announce) picked = id === NOT_SURE ? null : id;
}

// A mouse over another tooth borrows the name tag for as long as it is there.
let hovered = null;
function hoverName(id) {
  hovered = id;
  $('tooth-name').textContent = toothName(id ?? chosen) || 'Choose a tooth';
  placeName();
}

// ---- The name sits beside its tooth, joined by a line. Without a 3D tooth it rests below. ----
function placeName() {
  const shown = hovered ?? chosen;
  const name = $('tooth-name');
  const line = $('leader');
  const tooth = shown !== NOT_SURE && mouth?.point(shown);
  if (!tooth) {
    name.style.cssText = '';
    line.removeAttribute('d');
    return;
  }
  const stage = $('stage');
  const area = stage.getBoundingClientRect();
  const size = area.width / stage.offsetWidth || 1; // the closing section scales the mouth in
  const x = (tooth.x - area.left) / size;
  const y = (tooth.y - area.top) / size;
  const half = name.offsetWidth / 2;
  const nx = Math.max(half + 12, Math.min(stage.offsetWidth - half - 12, x));
  // It prefers the space between the jaws, but never covers the tooth it names.
  const tall = name.offsetHeight;
  const clear = stage.offsetHeight * 0.05 + 16;
  const between = (mouth.gap() - area.top) / size - tall / 2;
  const isLower = '34'.includes(shown[1]);
  const ny = isLower ? Math.min(between, y - clear - tall) : Math.max(between, y + clear);
  name.style.cssText = `left:${nx}px;top:${ny}px;bottom:auto`;
  line.setAttribute('d', `M${x} ${y}L${nx} ${isLower ? ny + tall : ny}`);
}

// ---- Places. The canvas, the mouth's name tag and its line travel between them. ----
const places = createPlaces();
let studio = null;
let treatments = null; // the 3D or 2D view of the treatment scene
let arrived = 0; // how far the mouth has come into the closing section
const scene = document.querySelector('[data-scene-view]');
const treatment = createTreatmentStage(stageSection, carried.stage);

function showMouth(place) {
  if (rig.parentElement !== place) place.append(rig);
  mouth?.setOpen(place.id === 'closing-place' ? arrived : 1);
  if (mouth?.world) studio.show(mouth.world, $('stage'));
  placeName();
}

function showTreatment(place) {
  if (scene.parentElement !== place) place.append(scene);
  if (!treatments?.isReady()) return;
  if (treatments.world) studio.show(treatments.world, scene);
  if (place.dataset.place !== 'treatment') return;
  treatment.play({ onStart: () => studio?.startTiming(), onEnd: () => studio?.endTiming() });
}

for (const el of document.querySelectorAll('[data-place]')) {
  places.add(el, el.dataset.place === 'treatment' || !rig ? showTreatment : showMouth);
}

// ---- Booking ----
const booking = createBooking({
  onOpen({ treatment: name }) {
    // A treatment booked from the price list has no tooth, so the mouth beside it rests.
    if (rig && name) {
      rig.classList.add('is-resting');
      mouth?.select(null);
    }
    if (laptop.matches) places.force($('booking-place'));
  },
  onClose() {
    if (rig?.classList.contains('is-resting')) {
      rig.classList.remove('is-resting');
      mouth?.select(chosen);
    }
    places.force(null);
  },
  onChangeTooth() {
    scrollTo({ top: 0, behavior: 'instant' });
    $('see-times').focus({ preventScroll: true });
  },
});

const middleOf = (el) => {
  const box = el.getBoundingClientRect();
  return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
};

function openBooking(e) {
  const button = middleOf(e.currentTarget);
  if (pageTreatment) return booking.open({ treatment: pageTreatment }, button);
  if (!chosen) choose(FIRST_TOOTH);
  const tooth = mouth?.point(chosen);
  const onScreen = tooth && tooth.y > 0 && tooth.y < innerHeight;
  return booking.open({ tooth: chosen }, onScreen ? tooth : button);
}
for (const el of document.querySelectorAll('[data-book]')) el.addEventListener('click', openBooking);

if (rig) {
  $('tooth-list').append(
    ...groups.map(({ label, teeth }) =>
      h('optgroup', { label }, ...teeth.map((t) => new Option(t.name, t.id))),
    ),
  );
  $('tooth-list').addEventListener('change', (e) => {
    if (e.target.value) choose(e.target.value, { face: true });
  });
  $('not-sure').addEventListener('click', (e) => {
    choose(NOT_SURE);
    openBooking(e);
  });
  setUpWorries();
  setUpPrices({ onBook: (name, e) => booking.open({ treatment: name }, middleOf(e.currentTarget)) });
  setUpVisit();
}

if (rig && carried.tooth) choose(carried.tooth, { announce: false });

// ---- Links to other pages take the chosen tooth and the treatment's position along ----
document.addEventListener(
  'click',
  (e) => {
    const link = e.target.closest?.('a[href]');
    const here = location.origin + location.pathname;
    if (!link || !link.href.startsWith(location.origin)) return;
    if (link.href.split(/[?#]/)[0] === here) return;
    link.href = withCarried(link.href, {
      tooth: picked,
      stage: { mode: treatment.mode(), p: treatment.position() },
    });
  },
  true,
);
addEventListener('pageswap', (e) => {
  if (!rig || !e.viewTransition) return;
  const box = stageSection.getBoundingClientRect();
  const isInView = box.top < innerHeight / 2 && box.bottom > innerHeight / 2;
  document.documentElement.classList.toggle('carry-stage', isInView);
});
// Coming back with the browser's Back button shows the page as it was left.
addEventListener('pageshow', () => document.documentElement.classList.remove('carry-stage'));

// ---- 3D or 2D ----
const pointOutFirstTooth = () => chosen ?? choose(FIRST_TOOTH, { announce: false });
const view = { onChoose: choose, onOpen: pointOutFirstTooth, onHover: hoverName };

function use2d({ opening = false } = {}) {
  studio?.destroy();
  studio = null;
  if (rig) {
    mouth = createMouth2d($('stage'), { ...view, chosen, opening });
    if (!opening) pointOutFirstTooth();
  }
  treatments = createTreatments2d(scene);
  treatment.setView(treatments);
  places.refresh();
}

// The 3D loads after the words and buttons are on screen. Without WebGL, without
// the model, or on a slow device, the 2D drawings take over.
async function use3d() {
  try {
    const { createStudio } = await import('./studio.js');
    studio = createStudio({ onFail: () => asked !== '3d' && setTimeout(use2d) });
    if (rig) {
      const { createMouth3d } = await import('./mouth3d.js');
      mouth = await createMouth3d(studio, { ...view, opening: !calm, onMove: placeName });
      if (chosen) mouth.select(chosen);
      else if (calm) pointOutFirstTooth();
      places.refresh();
    }
    const { createTreatments3d } = await import('./treatments3d.js');
    if (!studio) return; // already given up on 3D
    treatments = createTreatments3d(studio, { dark: Boolean(rig) });
    treatments.whenReady(places.refresh);
    // On the homepage the stage is further down, so build it when it comes near.
    if (rig) await near(stageSection);
    if (studio) await treatment.setView(treatments);
  } catch (error) {
    console.warn('3D not available, using the 2D drawings.', error);
    use2d({ opening: !calm });
  }
}

function near(el) {
  return new Promise((resolve) => {
    const sight = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        sight.disconnect();
        resolve();
      },
      { rootMargin: '100% 0px' },
    );
    sight.observe(el);
  });
}

if (asked === '2d') use2d({ opening: !calm });
else requestAnimationFrame(() => setTimeout(use3d));

// ---- Scrolling that moves things: only on a laptop with a mouse, and only if welcome ----
const smooth = matchMedia(
  '(min-width: 900px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)',
);
if (rig && smooth.matches) {
  import('./motion.js').then(({ startMotion }) =>
    startMotion({
      stageSection,
      treatment,
      closingPlace: $('closing-place'),
      onArrive(amount) {
        arrived = amount;
        if (places.isCurrent($('closing-place'))) mouth?.setOpen(amount);
      },
    }),
  );
} else {
  arrived = 1;
}
