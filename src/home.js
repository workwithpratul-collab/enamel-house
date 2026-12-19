// The homepage sections that answer to taps: the four worries and the price list.
import { config } from './config.js';
import { openingRows, priceRange, rupees } from './booking-logic.js';
import { treatments } from './treatments.js';
import { createMap } from './mouth2d.js';
import { roll } from './roll.js';
import { $, h, laptop } from './dom.js';

// ---- Four worries. One answer is always open on a laptop; on a phone they open and close. ----
export function setUpWorries() {
  const items = [...document.querySelectorAll('.worry')];
  const button = (item) => item.querySelector('button');
  const isOpen = (item) => button(item).getAttribute('aria-expanded') === 'true';
  const open = (item, yes) => {
    button(item).setAttribute('aria-expanded', String(yes));
    item.querySelector('.worry-answer').hidden = !yes;
  };
  for (const item of items) {
    button(item).addEventListener('click', () => {
      const close = !laptop.matches && isOpen(item);
      items.forEach((other) => open(other, other === item && !close));
    });
  }
  laptop.addEventListener('change', () => {
    if (laptop.matches && !items.some(isOpen)) open(items[0], true);
  });

  // The sample plan adds up its own lines.
  const lines = [['Root canal', config.prices.root.from], ['Crown', config.prices.crown.from]];
  $('plan-lines').append(
    ...lines.map(([name, price]) => h('div', {}, h('dt', {}, name), h('dd', {}, rupees(price)))),
    h(
      'div',
      { class: 'plan-total' },
      h('dt', {}, 'Total'),
      h('dd', {}, rupees(lines.reduce((sum, [, price]) => sum + price, 0))),
    ),
  );
}

const bookLabel = (name) => {
  const thing = name.toLowerCase();
  if (thing === 'teeth alignment') return `Book ${thing}`;
  return `Book ${/^[aeiou]/.test(thing) ? 'an' : 'a'} ${thing}`;
};

// ---- Prices. The open row lights up where the treatment applies on the small mouth. ----
export function setUpPrices({ onBook }) {
  const map = $('price-map');
  const light = createMap(map);
  const list = $('price-list');

  const rows = treatments.map((t) => {
    const price = config.prices[t.id];
    const place = h('div', { class: 'price-map-slot' }); // the mouth sits here on a phone
    const detail = h(
      'div',
      { class: 'price-detail', id: `price-${t.id}`, hidden: true },
      h('div', { class: 'price-words' },
        h('p', {}, t.about),
        h('p', { class: 'price-where' }, t.where),
        h(
          'p',
          { class: 'price-links' },
          h('button', { class: 'button', type: 'button', onclick: (e) => onBook(t.name, e) }, bookLabel(t.name)),
          t.page ? h('a', { class: 'button button-quiet', href: t.page }, 'See how it works') : null,
        ),
      ),
      place,
    );
    const range = h('span', { class: 'price-range' }, priceRange(price));
    const button = h(
      'button',
      { class: 'price-row', type: 'button', 'aria-expanded': 'false', 'aria-controls': detail.id },
      h('span', { class: 'price-name' }, t.name),
      h('span', { class: 'price-visits' }, price.visits),
      range,
    );
    const row = { t, button, detail, place };
    let isRolled = false;
    button.addEventListener('click', () => {
      open(detail.hidden ? row : null);
      if (detail.hidden || isRolled) return;
      isRolled = true; // once, the first time its details open
      const share = price.from / price.to;
      const write = (n) =>
        priceRange(n === price.to ? price : { from: Math.round((n * share) / 100) * 100, to: n });
      roll(range, 0, price.to, { write, duration: 700 });
    });
    list.append(h('li', {}, h('h3', {}, button), detail));
    return row;
  });

  let current = null;
  function open(row) {
    current = row;
    for (const r of rows) {
      r.button.setAttribute('aria-expanded', String(r === row));
      r.detail.hidden = r !== row;
    }
    light(row ? row.t.teeth : []);
    seat();
  }
  const aside = map.parentElement;
  const seat = () => (laptop.matches || !current ? aside : current.place).append(map);
  laptop.addEventListener('change', seat);
  open(rows[2]);
}

export function setUpVisit() {
  $('opening-times').append(
    ...openingRows(config.openingTimes).map(([days, time]) =>
      h('div', {}, h('dt', {}, days), h('dd', {}, time)),
    ),
  );
}
