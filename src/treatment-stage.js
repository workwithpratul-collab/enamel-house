// The words, buttons and slider around a treatment scene. It works the same with
// the 3D view, the 2D view, or no view at all yet.
import { scenes, stageAt } from './treatments.js';
import { calm, h } from './dom.js';

const PLAY_MS = 1400;
const FADE_MS = 250; // the still picture fades out before anything moves
// How large each still is on a narrow screen, so it lies exactly under the 3D. See .still.
const FIT = { align: 1.0833, implant: 1.05, root: 1.1304 };

// `carried` is where the visitor had moved a treatment on the page before.
export function createTreatmentStage(section, carried) {
  const find = (name) => section.querySelector(`[data-${name}]`);
  const slider = find('slider');
  const buttons = [...section.querySelectorAll('[data-mode]')];
  const link = find('treatment-link');
  // Says the new treatment aloud. The slider says its own stages as it moves.
  const says = h('p', { class: 'sr-only', 'aria-live': 'polite' });
  section.append(says);
  const position = { align: 0, implant: 0, root: 0 }; // each treatment remembers where it was
  let mode = section.dataset.scene;
  let view = null;
  let drive = null; // on a laptop, scrolling moves the slider, so the slider moves the scroll
  let playing = 0;
  const played = new Set(); // treatments that have shown their first movement
  let loading = null;
  if (carried && (buttons.length || carried.mode === mode)) {
    position[carried.mode] = carried.p;
    played.add(carried.mode);
  }

  function words() {
    const stage = stageAt(mode, position[mode]);
    find('stage-name').textContent = stage.name;
    find('stage-text').textContent = stage.text;
    slider.value = position[mode] * 1000;
    slider.style.setProperty('--at', position[mode]);
    slider.setAttribute('aria-valuetext', `${stage.name}. ${stage.text}`);
  }

  function set(p) {
    position[mode] = p;
    words();
    view?.set(p);
  }

  function marks() {
    find('marks').replaceChildren(
      ...scenes[mode].stages.map(({ at }) => {
        const mark = document.createElement('span');
        mark.style.setProperty('--at', at);
        return mark;
      }),
    );
    slider.setAttribute('aria-label', `${scenes[mode].name}, stage`);
  }

  function choose(next) {
    stop();
    mode = next;
    buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === mode)));
    if (link) {
      link.href = scenes[mode].page;
      link.textContent = `See how ${{ align: 'alignment', implant: 'an implant', root: 'a root canal' }[mode]} works`;
    }
    marks();
    words();
    const stage = stageAt(mode, position[mode]);
    says.textContent = `${scenes[mode].name}. ${stage.name}. ${stage.text}`;
    const still = section.querySelector('.still:not(.is-gone)');
    if (still && !view) {
      still.style.setProperty('--fit', FIT[mode]);
      still.firstElementChild.src = `./images/still-${mode}.webp`;
    }
    loading = view?.show(mode, position[mode]);
    if (drive) drive(position[mode]);
    else play();
  }

  const stop = () => {
    cancelAnimationFrame(playing);
    playing = 0;
    played.add(mode);
  };
  // Runs the first part of a treatment once by itself, to show what the slider does.
  async function play({ onStart, onEnd } = {}) {
    if (played.has(mode) || drive) return;
    played.add(mode);
    const now = mode;
    const rest = scenes[mode].rest;
    if (calm) {
      set(rest);
      return;
    }
    await loading;
    await new Promise((done) => setTimeout(done, FADE_MS));
    if (mode !== now || position[mode]) return; // moved on already
    let start;
    onStart?.();
    const frame = (time) => {
      start ??= time;
      const t = Math.min((time - start) / PLAY_MS, 1);
      set(rest * (1 - (1 - t) ** 3));
      if (t < 1) playing = requestAnimationFrame(frame);
      else onEnd?.();
    };
    playing = requestAnimationFrame(frame);
  }
  const move = (p) => (drive ? drive(p) : set(p));

  slider.addEventListener('input', () => {
    stop();
    move(slider.value / 1000);
  });
  buttons.forEach((b) => b.addEventListener('click', () => choose(b.dataset.mode)));

  if (carried && buttons.length) choose(carried.mode);
  marks();
  words();

  return {
    set,
    position: () => position[mode],
    mode: () => mode,
    setDrive(fn) {
      drive = fn;
    },
    setView(next) {
      view = next;
      loading = view.show(mode, position[mode]);
      return loading;
    },
    play,
  };
}
