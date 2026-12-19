// The owner's morning: four chairs, six unfinished treatments and a message ready to edit.
import { config } from './config.js';
import { rupees, whatsappLink } from './booking-logic.js';
import { createMap, drawTooth } from './mouth2d.js';
import { roll } from './roll.js';
import { toothName } from './teeth.js';
import { $, calm, copy, h, laptop } from './dom.js';
import {
  chairs, clock, day, findChair, freeGaps, freeHours, patientMessage, sumOf, toothNumber, unfinished,
} from './story-logic.js';

const ASK = "Hi, I saw the Enamel House demo and I'd like to talk about this for my clinic.";

export function setUpMorning() {
  // ---- The total is always the sum of the list below it ----
  const total = sumOf(unfinished);
  $('owed-total').textContent = rupees(total);
  if (!calm) {
    const sight = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        sight.disconnect();
        roll($('owed-total'), 0, total);
      },
      { threshold: 1 },
    );
    sight.observe($('owed-total'));
  }

  // ---- Four chairs across the day ----
  const span = (from, to) => `--from:${from - day.open};--long:${to - from}`;
  $('day-title').textContent = `${freeHours} chair hours are still free today`;
  for (let hour = day.open; hour < day.close; hour++) {
    $('day-hours').append(h('span', {}, String(hour % 12 || 12)));
  }
  const lanes = chairs.map((blocks, i) => {
    const lane = h(
      'div',
      { class: 'lane', 'aria-hidden': true },
      ...blocks.map(([from, to, who, what]) =>
        h('div', { class: 'block', style: span(from, to) }, h('b', {}, who), h('span', {}, what)),
      ),
    );
    const free = freeGaps(blocks).map(([from, to]) => `${clock(from)} to ${clock(to)}`);
    $('day-chairs').append(
      h(
        'li',
        {},
        h('p', { class: 'lane-name' }, `Chair ${i + 1}`, h('span', { class: 'sr-only' }, `. Free ${free.join(', ')}.`)),
        lane,
      ),
    );
    return lane;
  });

  // ---- The list. Choosing a patient writes the message and holds a free chair for them. ----
  const light = createMap($('writer-mouth'));
  const held = h('div', { class: 'block is-held' });
  const rows = unfinished.map((patient) => {
    const place = h('div', { class: 'waiting-slot' }); // the message sits here on a phone
    const badge = h('span', { class: 'waiting-tooth' }, drawTooth(patient.tooth), h('b', {}, toothNumber(patient.tooth)));
    const button = h(
      'button',
      { class: 'button button-line', type: 'button', 'aria-expanded': 'false', 'aria-controls': 'writer' },
      'Prepare message',
      h('span', { class: 'sr-only' }, ` for ${patient.name}`),
    );
    const item = h(
      'li',
      {},
      h(
        'div',
        { class: 'waiting-row' },
        badge,
        h(
          'div',
          { class: 'waiting-who' },
          h('h4', {}, patient.name),
          h('p', {}, `${patient.treatment}, ${toothName(patient.tooth).toLowerCase()}`),
        ),
        h('p', { class: 'waiting-owed' }, h('b', {}, rupees(patient.amount)), h('span', {}, patient.ago)),
        button,
      ),
      place,
    );
    const row = { patient, button, item, place };
    button.addEventListener('click', () => {
      open(current === row && !laptop.matches ? null : row);
      if (current && laptop.matches) $('writer-text').focus({ preventScroll: true });
    });
    $('waiting-list').append(item);
    return row;
  });

  let current = null;
  function open(row) {
    current = row;
    for (const r of rows) {
      r.button.setAttribute('aria-expanded', String(r === row));
      r.item.classList.toggle('is-open', r === row);
    }
    $('writer-status').textContent = '';
    held.remove();
    if (row) {
      const { patient } = row;
      light([patient.tooth]);
      $('writer-title').textContent = `Message to ${patient.name}`;
      $('writer-text').value = patientMessage(patient);
      const slot = findChair(patient.hours);
      if (slot) {
        held.style.cssText = span(slot.from, slot.to);
        held.replaceChildren(drawTooth(patient.tooth), h('b', {}, patient.name.split(' ')[0]));
        lanes[slot.chair - 1].append(held);
      }
    }
    seat();
  }
  function seat() {
    (laptop.matches || !current ? $('writer-place') : current.place).append($('writer'));
  }
  laptop.addEventListener('change', () => (laptop.matches && !current ? open(rows[0]) : seat()));
  open(laptop.matches ? rows[0] : null);

  $('writer-copy').addEventListener('click', async () => {
    const done = await copy($('writer-text'));
    $('writer-status').textContent = done
      ? 'Copied. Paste it in any chat.'
      : 'The message is selected. Copy it from here.';
  });
}

// ---- The closing. The tooth has crossed over; without a number the button stays away. ----
export function setUpAsk() {
  $('ask-tooth').append(drawTooth('t36'));
  // The outline of a tooth that has not been built yet.
  $('real-tooth').append(...[...drawTooth('t36').querySelectorAll('.enamel, .groove')]);
  const link = whatsappLink(config.whatsappNumber, ASK);
  if (link) {
    $('ask-whatsapp').href = link;
    $('ask-whatsapp').hidden = false;
  } else {
    console.info('Owner WhatsApp button hidden: add whatsappNumber in src/config.js to show it.');
  }
}
