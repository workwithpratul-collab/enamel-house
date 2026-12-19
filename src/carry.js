// What goes along to the next page: the tooth the visitor chose and how far a treatment had
// moved. It travels in the link itself, so nothing is stored, and leaves the address on arrival.
import { scenes } from './treatments.js';
import { NOT_SURE, toothName } from './teeth.js';

export function readCarried(search) {
  const asked = new URLSearchParams(search);
  const tooth = asked.get('tooth');
  const [mode, at] = (asked.get('at') ?? '').split(':');
  const p = Number(at);
  return {
    tooth: tooth !== NOT_SURE && toothName(tooth) ? tooth : null,
    stage: Object.hasOwn(scenes, mode) && at && p >= 0 && p <= 1 ? { mode, p } : null,
  };
}

export function withCarried(href, { tooth, stage }) {
  const url = new URL(href);
  if (tooth) url.searchParams.set('tooth', tooth);
  else url.searchParams.delete('tooth');
  if (stage?.p > 0) url.searchParams.set('at', `${stage.mode}:${stage.p.toFixed(3)}`);
  else url.searchParams.delete('at');
  return url.href;
}

// Cleans the address once the page has read it.
export function dropCarried() {
  const url = new URL(location.href);
  if (!url.searchParams.has('tooth') && !url.searchParams.has('at')) return;
  url.searchParams.delete('tooth');
  url.searchParams.delete('at');
  history.replaceState(history.state, '', url);
}
