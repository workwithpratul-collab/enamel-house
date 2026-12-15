import { config } from './config.js';
import { groups, toothName, NOT_SURE } from './teeth.js';
import { createMouth2d } from './mouth2d.js';
import { createBooking } from './booking.js';
import { createPlaces } from './places.js';
import { $, calm, laptop } from './dom.js';

const FIRST_TOOTH = 't36'; // lower left first molar, the one the opening points out

for (const el of document.querySelectorAll('[data-clinic-name]')) el.textContent = config.clinicName;
$('tooth-list').append(
  ...groups.map(({ label, teeth }) => {
    const group = document.createElement('optgroup');
    group.label = label;
    group.append(...teeth.map((t) => new Option(t.name, t.id)));
    return group;
  }),
);

// ---- The chosen tooth. It lives here; a mouth view only shows it, so views can be swapped. ----
let chosen = null;
let mouth = null;

function choose(id, { announce = true, face = false } = {}) {
  chosen = id;
  mouth?.select(id, { face });
  $('tooth-list').value = id === NOT_SURE ? '' : id;
  $('tooth-name').textContent = toothName(id);
  placeName();
  if (announce) $('announce').textContent = `Chosen: ${toothName(id)}`;
  booking.setTooth(id);
}

// ---- The name sits beside its tooth, joined by a line. Without a 3D tooth it rests below. ----
function placeName() {
  const name = $('tooth-name');
  const line = $('leader');
  const tooth = chosen !== NOT_SURE && mouth?.point();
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
  const isLower = '34'.includes(chosen[1]);
  const ny = isLower ? Math.min(between, y - clear - tall) : Math.max(between, y + clear);
  name.style.cssText = `left:${nx}px;top:${ny}px;bottom:auto`;
  line.setAttribute('d', `M${x} ${y}L${nx} ${isLower ? ny + tall : ny}`);
}

// ---- Places the mouth can be. The canvas, its name tag and its line travel together. ----
const places = createPlaces();
let studio = null;

function showMouth(place) {
  if ($('rig').parentElement !== place) place.append($('rig'));
  if (mouth?.world) studio.show(mouth.world, $('stage'));
  placeName();
}
for (const el of document.querySelectorAll('[data-place="mouth"]')) places.add(el, showMouth);

// ---- Booking ----
const booking = createBooking({
  onOpen: () => laptop.matches && places.force($('booking-place')),
  onClose: () => places.force(null),
  onChangeTooth() {
    scrollTo({ top: 0, behavior: 'instant' });
    $('see-times').focus({ preventScroll: true });
  },
});

function openBooking(e) {
  if (!chosen) choose(FIRST_TOOTH);
  const button = e.currentTarget.getBoundingClientRect();
  const tooth = mouth?.point();
  const onScreen = tooth && tooth.y > 0 && tooth.y < innerHeight;
  booking.open(
    { tooth: chosen },
    onScreen ? tooth : { x: button.left + button.width / 2, y: button.top + button.height / 2 },
  );
}

$('tooth-list').addEventListener('change', (e) => {
  if (e.target.value) choose(e.target.value, { face: true });
});
for (const el of document.querySelectorAll('[data-book]')) el.addEventListener('click', openBooking);
$('not-sure').addEventListener('click', (e) => {
  choose(NOT_SURE);
  openBooking(e);
});

// ---- The mouth ----
const pointOutFirstTooth = () => chosen ?? choose(FIRST_TOOTH, { announce: false });
const view = { onChoose: choose, onOpen: pointOutFirstTooth };

function use2d({ opening = false } = {}) {
  studio?.destroy();
  studio = null;
  mouth = createMouth2d($('stage'), { ...view, chosen, opening });
  if (!opening) pointOutFirstTooth();
  places.refresh();
}

// The 3D mouth loads after the words and buttons are on screen.
// Without WebGL, without the model, or on a slow device, the 2D mouth takes over.
async function use3d() {
  try {
    const [{ createStudio }, { createMouth3d }] = await Promise.all([
      import('./studio.js'),
      import('./mouth3d.js'),
    ]);
    studio = createStudio({ onFail: () => setTimeout(use2d) });
    mouth = await createMouth3d(studio, { ...view, opening: !calm, onMove: placeName });
    if (chosen) mouth.select(chosen);
    else if (calm) pointOutFirstTooth();
    places.refresh();
  } catch (error) {
    console.warn('3D mouth not available, using the 2D one.', error);
    use2d({ opening: !calm });
  }
}

if (new URLSearchParams(location.search).get('view') === '2d') use2d({ opening: !calm });
else requestAnimationFrame(() => setTimeout(use3d));
