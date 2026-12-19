// The owner story's content and rules, with no page code, so they can be tested on their own.
import { config } from './config.js';
import { toothName } from './teeth.js';

// Medical text here and in story-views.js: to be checked by the clinic's dentist.

// ---- The six scenes ----
// `line` is the message for the owner. Each tap has the side it starts on and what it changes.
export const scenes = [
  {
    when: '10:40 pm',
    line: 'You get bookings while you’re closed.',
    tell: 'Riya’s tooth hurts. Your clinic is shut for the night.',
    taps: [{ from: 'phone', said: 'Her booking is already on your screen.' }],
  },
  {
    when: '10:41 pm',
    line: 'Fewer calls for your front desk.',
    tell: 'A message asks Riya to confirm.',
    taps: [{ from: 'phone', said: 'Chair 2 is reserved for 11:00. Nobody had to call.' }],
  },
  {
    when: 'Next day',
    line: 'Patients understand what they’re paying for.',
    tell: 'The dentist has looked. The plan goes on the tooth.',
    taps: [{ from: 'clinic', said: 'Riya sees the same tooth, the steps and the price.' }],
  },
  {
    when: 'That evening',
    line: 'You see which plans are accepted.',
    tell: 'Riya reads the plan at home and decides.',
    taps: [{ from: 'phone', said: 'Her plan moves from waiting to accepted.' }],
  },
  {
    when: 'Two weeks later',
    line: 'Nobody gets forgotten.',
    tell: 'Riya missed sitting 2. She means to come later.',
    taps: [{ from: 'phone', said: 'She is on your unfinished list the same day.' }],
  },
  {
    when: 'A week later',
    line: 'You recover work you would have lost.',
    tell: 'Riya has gone quiet. Your front desk sends one message.',
    taps: [
      { from: 'clinic', said: 'It reaches her phone. One tap books the sitting.' },
      { from: 'phone', said: 'She came back and finished. The tooth is healed.' },
    ],
  },
];

// Next first plays the scene's tap, then moves to the next scene. Back is its exact reverse.
const beats = scenes.flatMap(({ taps }, scene) =>
  Array.from({ length: taps.length + 1 }, (_, step) => ({ scene, step })),
);

export function createStory() {
  let at = 0;
  const move = (by) => {
    const to = Math.max(0, Math.min(beats.length - 1, at + by));
    const moved = to !== at;
    at = to;
    return moved;
  };
  const story = {
    get scene() {
      return beats[at].scene;
    },
    get step() {
      return beats[at].step;
    },
    get isFirst() {
      return at === 0;
    },
    get isLast() {
      return at === beats.length - 1;
    },
    next: () => move(1),
    back: () => move(-1),
  };
  return story;
}

// Which way a key moves the story: 1, -1 or 0.
export const keyStep = ({ key, altKey, ctrlKey, metaKey, shiftKey }) =>
  altKey || ctrlKey || metaKey || shiftKey ? 0 : { ArrowRight: 1, ArrowLeft: -1 }[key] ?? 0;

// ---- Riya's plan and the plans already accepted that week. All made up. ----
export const riyaPlan = {
  steps: ['Open and clean', 'Fill and seal', 'Crown'],
  total: config.prices.root.from + config.prices.crown.from,
};
export const acceptedPlans = [
  { name: 'Arun', treatment: 'Filling', amount: 2400 },
  { name: 'Meena', treatment: 'Crown', amount: 8500 },
];

export const sumOf = (list) => list.reduce((sum, { amount }) => sum + amount, 0);

// ---- The owner's morning: one sample day and six invented patients ----
export const day = { open: 10, close: 20 };
export const chairs = [
  [[10, 11, 'Nisha', 'Cleaning'], [11, 12.5, 'Farhan', 'Filling'], [14, 15.5, 'Lata', 'Crown'], [16, 18, 'Vikas', 'Implant']],
  [[10, 11, 'Rohit', 'Check-up'], [11, 12, 'Priya', 'Root canal'], [12, 13, 'Dev', 'Filling'], [15, 16, 'Salma', 'Cleaning'], [17, 19, 'Gita', 'Crown']],
  [[10.5, 12, 'Ajay', 'Root canal'], [12, 13, 'Neha', 'Check-up'], [17, 18, 'Om', 'Filling']],
  [[11, 13, 'Sunita', 'Implant'], [14, 16, 'Karan', 'Braces'], [16, 17, 'Asha', 'Braces'], [17, 19.5, 'Joseph', 'Root canal']],
];

export function freeGaps(blocks) {
  const gaps = [];
  let free = day.open;
  for (const [from, to] of blocks) {
    if (from > free) gaps.push([free, from]);
    free = to;
  }
  if (free < day.close) gaps.push([free, day.close]);
  return gaps;
}

export const freeHours = chairs.flatMap(freeGaps).reduce((sum, [from, to]) => sum + to - from, 0);

export const clock = (hour) =>
  `${Math.floor(hour) % 12 || 12}:${hour % 1 ? '30' : '00'} ${hour < 12 ? 'am' : 'pm'}`;

// `hours` is how long the next sitting takes.
export const unfinished = [
  { name: 'Suresh Verma', tooth: 't47', treatment: 'Implant', left: 'The new tooth still has to go on', amount: 24000, ago: '5 months ago', hours: 2 },
  { name: 'Imran Qureshi', tooth: 't25', treatment: 'Crown', left: 'The crown is ready to be fitted', amount: 8000, ago: '2 months ago', hours: 1 },
  { name: 'Harpreet Singh', tooth: 't37', treatment: 'Root canal', left: 'One sitting is left', amount: 5800, ago: '6 weeks ago', hours: 1.5 },
  { name: 'Meera Dewangan', tooth: 't14', treatment: 'Filling', left: 'The temporary filling needs replacing', amount: 1800, ago: '1 month ago', hours: 1 },
  { name: 'Kavita Sahu', tooth: 't46', treatment: 'Root canal', left: 'Two sittings are left', amount: 6500, ago: '3 weeks ago', hours: 1.5 },
  { name: 'Anjali Tiwari', tooth: 't11', treatment: 'Crown', left: 'The crown still has to be fitted', amount: 7500, ago: '12 days ago', hours: 1 },
];

// The first free chair today that is long enough, from 1 pm so there is time to reply.
export function findChair(hours, notBefore = 13) {
  const fits = chairs.flatMap((blocks, i) =>
    freeGaps(blocks)
      .map(([from, to]) => ({ chair: i + 1, from: Math.max(from, notBefore), to }))
      .filter(({ from, to }) => to - from >= hours),
  );
  const [best] = fits.sort((a, b) => a.from - b.from);
  return best ? { chair: best.chair, from: best.from, to: best.from + hours } : null;
}

export const toothNumber = (id) => id.slice(1);

export function patientMessage(patient, clinicName = config.clinicName) {
  const slot = findChair(patient.hours);
  const tooth = `${toothName(patient.tooth).toLowerCase()} (tooth ${toothNumber(patient.tooth)})`;
  return [
    `Namaste ${patient.name.split(' ')[0]} ji, this is ${clinicName}.`,
    `Your ${patient.treatment.toLowerCase()} on the ${tooth} is not finished yet. ${patient.left}.`,
    slot
      ? `We have a free chair today at ${clock(slot.from)}. If that doesn’t suit you, tell us a day that does.`
      : 'Please tell us a day that suits you.',
    'If you have any question first, just reply here.',
  ].join('\n\n');
}
