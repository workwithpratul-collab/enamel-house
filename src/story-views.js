// What each screen shows at every point of the story. Both are drawn from the scene and step alone.
// Medical text here: to be checked by the clinic's dentist.
import { h } from './dom.js';
import { rupees } from './booking-logic.js';
import { createMap, drawTooth } from './mouth2d.js';
import { config } from './config.js';
import { toothName } from './teeth.js';
import { acceptedPlans, riyaPlan, sumOf, unfinished } from './story-logic.js';

export const TOOTH = 't36';
const name = toothName(TOOTH);
const total = rupees(riyaPlan.total);

const mouth = (state = 'is-lit') => {
  const host = h('div', { class: 'scr-mouth' });
  createMap(host)(state === 'is-lit' ? [TOOTH] : []);
  if (state) host.querySelector(`[data-tooth=${TOOTH}]`).classList.add(state);
  return host;
};
const tooth = (extra = '') => {
  const el = drawTooth(TOOTH);
  if (extra) el.firstChild.classList.add(extra);
  return el;
};
const p = (text, cls) => h('p', { class: cls }, text);
const big = (text) => p(text, 'scr-title');
const hot = (label) => h('button', { class: 'button hot', type: 'button', 'data-hot': true }, label);
const done = (label) => p(label, 'scr-done is-new');
const healed = () => p('Healed', 'scr-healed is-new');

const steps = (finished = 0) =>
  h(
    'ol',
    { class: 'scr-steps' },
    ...riyaPlan.steps.map((step, i) =>
      h('li', { class: i < finished ? 'is-done' : null }, step, i < finished ? h('span', {}, 'done') : null),
    ),
  );
const price = () => h('p', { class: 'scr-price' }, 'Total ', h('b', {}, total));

// ---- Riya's phone. Each view is a picture and some words; they stack or sit side by side. ----
const plan = (title, finished, ...rest) => [
  h('div', { class: 'scr-one' }, tooth()),
  h('div', { class: 'scr-words' }, big(title), steps(finished), ...rest),
];
const chat = (...bubbles) => [
  h(
    'div',
    { class: 'chat' },
    h('p', { class: 'chat-who' }, config.clinicName),
    ...bubbles,
  ),
];
const theirs = (isNew, ...parts) =>
  h('div', { class: `bubble${isNew ? ' is-new' : ''}` }, tooth(), h('div', {}, ...parts));
const hers = (text) => p(text, 'bubble bubble-hers is-new');

const book = (...rest) => [mouth(), h('div', { class: 'scr-words' }, big(name), p('Tomorrow, 11:00 am'), ...rest)];
const confirm = (...rest) =>
  chat(theirs(false, p('Hello Riya, we have your booking for tooth 36. Tomorrow at 11:00 am.')), ...rest);
const quiet = () => plan('Tooth 36', 1, p('No visit booked.', 'is-new'));

const phone = [
  [() => book(hot('Book this time')), () => book(done('Booked'))],
  [() => confirm(hot('Yes, I’ll come')), () => confirm(hers('Yes, I’ll come'))],
  [
    () => [h('div', { class: 'scr-one' }, tooth()), h('div', { class: 'scr-words' }, big('Tooth 36'), p('Your plan shows here once the dentist has looked.'))],
    () => plan('Your plan', 0, price()),
  ],
  [() => plan('Your plan', 0, price(), hot('Accept this plan')), () => plan('Your plan', 0, price(), done('You accepted'))],
  [() => plan('You missed sitting 2', 1, hot('Remind me later')), quiet],
  [
    quiet,
    () => chat(theirs(true, p('Hello Riya, tooth 36 still needs two sittings. Is Saturday at 10:30 am good for you?')), hot('Book Saturday')),
    () => [
      h('div', { class: 'scr-one' }, tooth('is-healed')),
      h('div', { class: 'scr-words' }, big('Tooth 36 is finished'), steps(3), healed()),
    ],
  ],
];

// ---- The clinic's screen ----
const desk = (title, ...body) => [h('p', { class: 'desk-title' }, title, h('span', {}, 'Sample')), h('div', { class: 'desk-body' }, ...body)];
const words = (...parts) => h('div', { class: 'scr-words' }, ...parts);
const row = (cls, ...parts) => h('div', { class: `desk-row ${cls}` }, ...parts);

const HOURS = ['10', '11', '12', '1'];
const tomorrow = [[[0, 1], [2, 2]], [[2, 1]], [[0, 2], [3, 1]], [[1, 1], [2, 2]]]; // start, length
const board = (isReserved) =>
  h(
    'div',
    { class: 'board' },
    h('div', { class: 'board-hours', 'aria-hidden': true }, ...HOURS.map((t) => h('span', {}, t))),
    ...tomorrow.map((blocks, i) =>
      h(
        'div',
        { class: 'board-chair' },
        p(`Chair ${i + 1}`),
        ...blocks.map(([from, long]) => h('span', { class: 'board-busy', style: `--from:${from};--long:${long}` })),
        i === 1
          ? h(
              'span',
              { class: `board-riya${isReserved ? ' is-reserved' : ''}`, style: '--from:1;--long:1' },
              tooth(),
              h('span', {}, 'Riya'),
            )
          : null,
      ),
    ),
  );

const file = (...rest) => desk('Riya, tooth 36', mouth(), words(steps(), price(), ...rest));

const pile = (title, ...rows) => h('div', { class: 'pile' }, p(title, 'pile-title'), ...rows);
const riyaCard = (isNew, detail) =>
  row(`is-riya${isNew ? ' is-new' : ''}`, tooth(), h('div', {}, h('b', {}, 'Riya'), p(detail)));
const plans = (isAccepted) => {
  const before = sumOf(acceptedPlans);
  const after = before + riyaPlan.total;
  return desk(
    'Plans this week',
    pile('Waiting', isAccepted ? p('None') : riyaCard(false, total)),
    pile(
      'Accepted',
      h(
        'p',
        { class: 'sum', 'data-from': isAccepted ? before : null, 'data-to': isAccepted ? after : null },
        rupees(isAccepted ? after : before),
      ),
      isAccepted ? riyaCard(true, total) : null,
      ...acceptedPlans.map((a) => row('', h('b', {}, a.name), p(rupees(a.amount)))),
    ),
  );
};

const others = unfinished.slice(-2).map((u) => [u.name.split(' ')[0], u.ago]);
const list = (isListed, isNew, action) =>
  desk(
    'Unfinished treatment',
    h(
      'div',
      { class: 'pile pile-wide' },
      isListed
        ? row(
            `is-riya${isNew ? ' is-new' : ''}`,
            tooth(),
            h('div', {}, h('b', {}, 'Riya'), p(`Sitting 2 missed. ${total} plan.`)),
            action,
          )
        : null,
      ...others.map(([who, ago]) => row('', h('b', {}, who), p(ago))),
      isListed ? null : row('is-riya is-late', tooth(), h('div', {}, h('b', {}, 'Riya'), p('Due in chair 2 at 11:00. Not here yet.'))),
    ),
  );

const clinic = [
  [
    () => desk('New bookings', mouth(''), words(big('Nothing new'), p('Last one came at 6:10 pm.'))),
    () =>
      desk(
        'New bookings',
        mouth(),
        h('div', { class: 'scr-words is-new' }, big('Riya'), p(`${name}, tooth 36`), p('Sharp, for a few days'), p('Tomorrow, 11:00 am')),
      ),
  ],
  [() => desk('Tomorrow', board(false)), () => desk('Tomorrow', board(true))],
  [() => file(hot('Add plan to tooth 36')), () => file(done('Sent to Riya'))],
  [() => plans(false), () => plans(true)],
  [() => list(false), () => list(true, true)],
  [
    () => list(true, false, hot('Send reminder')),
    () => list(true, false, p('Reminder sent')),
    () => desk('Riya, tooth 36', mouth('is-healed'), words(big('Treatment complete'), p(`${total} plan, all three sittings done.`), healed())),
  ],
];

export const views = { phone, clinic };
