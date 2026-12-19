// Small helpers shared by every part of the site.
export const $ = (id) => document.getElementById(id);

export const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';
export const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const laptop = matchMedia('(min-width: 900px)');

// Builds an element: h('p', { class: 'note' }, 'Hello').
export const h = (tag, props = {}, ...children) => {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (key.startsWith('on')) el.addEventListener(key.slice(2), value);
    else if (value === true) el.setAttribute(key, '');
    else if (value !== false && value != null) el.setAttribute(key, value);
  }
  el.append(...children.filter((c) => c != null));
  return el;
};

// Stops the page behind a full-screen layer from scrolling. Returns the undo.
export function lockPage() {
  const root = document.documentElement;
  const gap = innerWidth - root.clientWidth;
  root.style.overflow = 'hidden';
  document.body.style.paddingRight = `${gap}px`; // the scrollbar's width, so nothing shifts
  dispatchEvent(new Event('page-locked'));
  return () => {
    root.style.overflow = '';
    document.body.style.paddingRight = '';
    dispatchEvent(new Event('page-unlocked'));
  };
}

// Copies a text field. navigator.clipboard is missing on plain http, which is how a phone
// opens the dev server.
export async function copy(field) {
  try {
    await navigator.clipboard.writeText(field.value);
    return true;
  } catch {
    field.focus();
    field.select();
    return document.execCommand('copy');
  }
}
