// What every page has around its content: header colour, contact buttons, phone bar and menu.
import { config } from './config.js';
import { dialable, priceRange, whatsappLink } from './booking-logic.js';
import { $, calm, h, lockPage, EASE } from './dom.js';

export function setUpSite() {
  for (const el of document.querySelectorAll('[data-clinic-name]')) el.textContent = config.clinicName;
  if (!config.showTestimonials) document.querySelector('[data-testimonials]')?.remove();

  // On the homepage, links to its own sections scroll instead of loading the page again.
  const here = location.pathname.split('/').pop() || 'index.html';
  for (const a of document.querySelectorAll('nav a')) {
    if (a.getAttribute('href') === `./${here}`) a.setAttribute('aria-current', 'page');
  }
  for (const a of document.querySelectorAll('a[href*="index.html#"]')) {
    const id = a.getAttribute('href').split('#')[1];
    if ($(id)) a.setAttribute('href', `#${id}`);
  }

  for (const el of document.querySelectorAll('[data-price]')) {
    const price = config.prices[el.dataset.price];
    el.textContent = priceRange(price);
    el.nextElementSibling.textContent = `Sample price. ${price.visits}.`;
  }

  // ---- Contact buttons. Without a number they explain what is missing instead of breaking. ----
  const phone = dialable(config.phoneNumber);
  const whatsapp = whatsappLink(config.whatsappNumber, `Hello ${config.clinicName}, I have a question.`);
  for (const el of document.querySelectorAll('[data-contact]')) {
    el.append(
      phone
        ? h('a', { class: 'button', href: `tel:+${phone}` }, `Call +${phone}`)
        : h('p', { class: 'missing' }, 'Add the clinic phone number in config.js'),
      whatsapp
        ? h('a', { class: 'button button-line', href: whatsapp, target: '_blank', rel: 'noopener' }, 'Message on WhatsApp')
        : h('p', { class: 'missing' }, 'Add the clinic WhatsApp number in config.js'),
    );
  }
  if (whatsapp && $('bar-whatsapp')) {
    Object.assign($('bar-whatsapp'), { href: whatsapp, target: '_blank', rel: 'noopener' });
  }

  // ---- The header takes the colour of the section behind it ----
  const line = new IntersectionObserver(
    (entries) => {
      for (const e of entries) if (e.isIntersecting) $('top').dataset.tone = e.target.dataset.tone;
    },
    { rootMargin: '-34px 0px -100% 0px' },
  );
  for (const el of document.querySelectorAll('[data-tone]')) if (el !== $('top')) line.observe(el);

  // ---- The phone bar appears once the first screen has gone ----
  const first = document.querySelector('main > section');
  new IntersectionObserver(([e]) => {
    document.body.classList.toggle('past-first', !e.isIntersecting && e.boundingClientRect.top < 0);
  }).observe(first);

  setUpMenu();
}

function setUpMenu() {
  const menu = $('menu');
  let unlock = null;
  let closing = null;
  // It grows out of the menu button's corner and goes back into it.
  const from = 'circle(0% at calc(100% - 3rem) 2.1rem)';
  const to = 'circle(150% at calc(100% - 3rem) 2.1rem)';

  $('menu-open').addEventListener('click', () => {
    unlock = lockPage();
    menu.showModal();
    if (!calm) menu.animate({ clipPath: [from, to] }, { duration: 520, easing: EASE });
  });

  const shut = () => {
    closing?.cancel();
    closing = null;
    if (menu.open) menu.close();
    unlock?.();
    unlock = null;
  };
  const close = () => {
    if (calm) shut();
    if (calm || closing) return;
    closing = menu.animate(
      { clipPath: [to, from] },
      { duration: 260, easing: 'ease-in', fill: 'forwards' },
    );
    closing.onfinish = shut;
  };
  menu.addEventListener('cancel', (e) => {
    e.preventDefault();
    close();
  });
  menu.addEventListener('close', shut);
  $('menu-close').addEventListener('click', close);
  // A link or Book closes the menu at once, before its own action runs.
  for (const el of menu.querySelectorAll('a, [data-book]')) el.addEventListener('click', shut);
}
