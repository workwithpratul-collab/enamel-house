// The 2D mouth: an open mouth facing the visitor, drawn as SVG.
// The visitor can tap a tooth, drag sideways to turn it, or use the arrow keys.
import { upperRow, lowerRow, toothName } from './teeth.js';

const VIEW = 360; // the drawing is VIEW x VIEW, centred on 0,0
const ARCH = { a: 146, b: 140, gap: 8 }; // half width, depth, space between the jaws at the back
const MAX_TURN = 0.45; // radians
const SHUT = 0.3; // how flat each jaw looks before the mouth opens
const OPEN_MS = 900;

// Width along the arch and depth across it, in millimetres, from the front tooth back.
// Widths are evened out a little so the small front teeth stay easy to tap.
const SIZES = {
  upper: [[8.2, 7.2], [7, 6.6], [7.6, 8.2], [7.2, 9], [7.2, 9], [9.6, 11], [9.2, 10.6]],
  lower: [[6.4, 6.4], [6.6, 6.6], [7.2, 7.8], [7.2, 8], [7.4, 8.4], [10, 10.4], [9.6, 10.2]],
};

// Outlines seen from above, in half-widths. Up (negative y) faces the lips.
const INCISOR = [[-1, -0.35], [-0.7, -0.88], [0, -1], [0.7, -0.88], [1, -0.35], [0.55, 0.7], [0, 1], [-0.55, 0.7]];
const CANINE = [[-1, -0.1], [-0.62, -0.78], [0, -1.08], [0.62, -0.78], [1, -0.1], [0.55, 0.75], [0, 1], [-0.55, 0.75]];
const PREMOLAR = [[-0.96, -0.35], [-0.6, -0.9], [0, -1], [0.6, -0.9], [0.96, -0.35], [0.94, 0.35], [0.58, 0.9], [0, 1], [-0.58, 0.9], [-0.94, 0.35]];
const MOLAR = [[-1, -0.55], [-0.55, -1], [0, -0.91], [0.55, -1], [1, -0.55], [0.94, 0], [1, 0.55], [0.55, 1], [0, 0.91], [-0.55, 1], [-1, 0.55], [-0.94, 0]];
const SHAPES = [INCISOR, INCISOR, CANINE, PREMOLAR, PREMOLAR, MOLAR, MOLAR];

// Surface lines, each a start, a bend and an end.
const EDGE = [[[-0.58, -0.3], [0, -0.44], [0.58, -0.3]]];
const TIP = [[[-0.5, 0], [0, -0.3], [0.5, 0]]];
const VALLEY = [[[-0.5, 0], [0, 0.16], [0.5, 0]]];
const CROSS = [[[-0.6, -0.04], [0, 0.12], [0.6, -0.04]], [[0.04, -0.56], [-0.04, 0], [0.04, 0.56]]];
const GROOVES = [EDGE, EDGE, TIP, VALLEY, VALLEY, CROSS, CROSS];

// A molar seen close up, when it stands alone: its raised corners and the valleys between.
const ROUND = [[-1, 0], [-0.7, -0.75], [0, -1], [0.75, -0.7], [1, 0], [0.7, 0.75], [0, 1], [-0.75, 0.7]];
const CUSPS = [[-0.47, -0.5, 0.4, 0.37], [0.46, -0.52, 0.36, 0.33], [-0.49, 0.47, 0.36, 0.36], [0.5, 0.36, 0.3, 0.29], [0.2, 0.68, 0.23, 0.19]];
const FISSURES = [
  [[-0.74, -0.06], [-0.4, 0.06], [-0.04, -0.05]],
  [[-0.04, -0.05], [0.14, 0.12], [0.24, 0.3]],
  [[0.24, 0.3], [0.5, 0.02], [0.78, -0.06]],
  [[0, -0.74], [0.1, -0.36], [-0.04, -0.05]],
  [[0.24, 0.3], [0, 0.42], [-0.06, 0.74]],
  [[0.24, 0.3], [0.48, 0.52], [0.52, 0.7]],
  [[-0.74, -0.06], [-0.84, -0.12], [-0.86, -0.2]],
];

const n = (v) => Math.round(v * 10) / 10;
export const svg = (tag, attributes, ...children) => {
  const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attributes)) el.setAttribute(k, v);
  el.append(...children);
  return el;
};

// A smooth closed line through the points.
function blob(points, w, d) {
  const at = (i) => points[(i + points.length) % points.length];
  let path = `M${n(points[0][0] * w)} ${n(points[0][1] * d)}`;
  points.forEach((p, i) => {
    const [before, next, after] = [at(i - 1), at(i + 1), at(i + 2)];
    const c1 = [p[0] + (next[0] - before[0]) / 6, p[1] + (next[1] - before[1]) / 6];
    const c2 = [next[0] - (after[0] - p[0]) / 6, next[1] - (after[1] - p[1]) / 6];
    path += `C${[c1, c2, next].map(([x, y]) => `${n(x * w)} ${n(y * d)}`).join(' ')}`;
  });
  return `${path}Z`;
}
const groove = (lines, w, d) =>
  lines
    .map((line) => {
      const [a, bend, b] = line.map(([x, y]) => `${n(x * w)} ${n(y * d)}`);
      return `M${a}Q${bend} ${b}`;
    })
    .join('');

// Where each tooth sits: walk the arch from one back tooth to the other by length.
function placeTeeth(sizes) {
  const widths = [...sizes].reverse().concat(sizes).map(([w]) => w);
  const points = [];
  let length = 0;
  for (let i = 0; i <= 600; i++) {
    const t = -Math.PI / 2 + (Math.PI * i) / 600;
    const x = ARCH.a * Math.sin(t);
    const depth = ARCH.b * Math.cos(t);
    const last = points.at(-1);
    if (last) length += Math.hypot(x - last.x, depth - last.depth);
    points.push({ x, depth, length });
  }
  const scale = length / widths.reduce((a, b) => a + b);
  let walked = 0;
  const spots = widths.map((w) => {
    const middle = (walked + w / 2) * scale;
    walked += w;
    return points.find((p) => p.length >= middle);
  });
  return { spots, scale };
}

// `up` is -1 for the upper jaw and 1 for the lower.
function drawJaw(ids, sizes, up) {
  const y = (depth) => up * (ARCH.gap + depth);
  const end = (78 * Math.PI) / 180;
  const gx = n(ARCH.a * Math.sin(end));
  const gy = n(y(ARCH.b * Math.cos(end)));
  const jaw = svg(
    'g',
    {},
    up < 0
      ? svg('ellipse', { class: 'palate', cx: 0, cy: y(70), rx: 112, ry: 75 })
      : svg('ellipse', { class: 'tongue', cx: 0, cy: y(58), rx: 86, ry: 62 }),
    svg('path', {
      class: 'gum',
      d: `M${-gx} ${gy}A${ARCH.a} ${ARCH.b} 0 0 ${up < 0 ? 1 : 0} ${gx} ${gy}`,
    }),
  );

  const { spots, scale } = placeTeeth(sizes);
  ids.forEach((id, i) => {
    const kind = Number(id[2]) - 1;
    const { x, depth } = spots[i];
    const w = (sizes[kind][0] * scale * 0.95) / 2;
    const d = (sizes[kind][1] * scale) / 2;
    const out = [x / ARCH.a ** 2, (up * depth) / ARCH.b ** 2];
    const turn = (Math.atan2(out[0], -out[1]) * 180) / Math.PI;
    jaw.append(
      svg(
        'g',
        {
          class: 'tooth',
          'data-tooth': id,
          role: 'radio',
          'aria-label': toothName(id),
          transform: `translate(${n(x)} ${n(y(depth))}) rotate(${n(turn)})`,
        },
        svg(
          'g',
          { class: 'crown' },
          svg('path', { class: 'enamel', d: blob(SHAPES[kind], w, d) }),
          svg('path', { class: 'groove', d: groove(GROOVES[kind], w, d) }),
        ),
      ),
    );
  });
  return jaw;
}

// A small still mouth that lights up some of its teeth.
export function createMap(host) {
  const upper = drawJaw(upperRow, SIZES.upper, -1);
  const lower = drawJaw(lowerRow, SIZES.lower, 1);
  const half = VIEW / 2;
  host.replaceChildren(
    svg('svg', { class: 'map', viewBox: `${-half} ${-half} ${VIEW} ${VIEW}`, 'aria-hidden': true }, upper, lower),
  );
  const teeth = [...host.querySelectorAll('.tooth')];
  for (const el of teeth) el.removeAttribute('role');
  return (ids) => {
    for (const el of teeth) el.classList.toggle('is-lit', ids.includes(el.dataset.tooth));
  };
}

// One tooth on its own, in the same units and outline as in the mouth, so a tooth can
// leave a jaw and land on another drawing without changing shape.
export function drawTooth(id) {
  const sizes = SIZES['12'.includes(id[1]) ? 'upper' : 'lower'];
  const kind = Number(id[2]) - 1;
  const { scale } = placeTeeth(sizes);
  const w = (sizes[kind][0] * scale * 0.95) / 2;
  const d = (sizes[kind][1] * scale) / 2;
  const isMolar = SHAPES[kind] === MOLAR;
  const cusps = isMolar
    ? CUSPS.map(([x, y, cw, cd]) =>
        svg('path', {
          class: 'cusp',
          d: blob(ROUND, cw * w, cd * d),
          transform: `translate(${n(x * w)} ${n(y * d)})`,
        }),
      )
    : [];
  return svg(
    'svg',
    { class: 'one-tooth', viewBox: '-25 -25 50 50', 'aria-hidden': true },
    svg(
      'g',
      { class: 'tooth is-lit', 'data-tooth': id },
      svg('path', { class: 'enamel', d: blob(SHAPES[kind], w, d) }),
      ...cusps,
      svg('path', { class: 'groove', d: groove(isMolar ? FISSURES : GROOVES[kind], w, d) }),
    ),
  );
}

// `opening` plays the mouth opening and calls onOpen once it is open.
export function createMouth2d(host, { chosen, opening, onChoose, onOpen, onHover }) {
  const upper = drawJaw(upperRow, SIZES.upper, -1);
  const lower = drawJaw(lowerRow, SIZES.lower, 1);
  const root = svg(
    'svg',
    {
      class: 'mouth2d',
      viewBox: `${-VIEW / 2} ${-VIEW / 2} ${VIEW} ${VIEW}`,
      role: 'radiogroup',
      'aria-label': 'Teeth',
    },
    upper,
    lower,
  );
  host.replaceChildren(root);
  const teeth = new Map([...root.querySelectorAll('.tooth')].map((el) => [el.dataset.tooth, el]));

  let turn = 0;
  let open = opening ? SHUT : 1;
  function draw() {
    // Front teeth swing further than back teeth, which reads as the head turning.
    const c = Math.cos(turn);
    const s = Math.sin(turn) * 0.6;
    upper.setAttribute('transform', `matrix(${c} 0 ${-s} ${open} 0 0)`);
    lower.setAttribute('transform', `matrix(${c} 0 ${s} ${open} 0 0)`);
  }

  function select(id) {
    const tabStop = teeth.has(id) ? id : upperRow[0];
    for (const [key, el] of teeth) {
      el.setAttribute('aria-checked', key === id);
      el.setAttribute('tabindex', key === tabStop ? 0 : -1);
    }
  }

  if (opening) {
    let start;
    const frame = (now) => {
      start ??= now;
      const t = Math.min((now - start) / OPEN_MS, 1);
      open = SHUT + (1 - SHUT) * (1 - (1 - t) ** 3);
      draw();
      if (t < 1) requestAnimationFrame(frame);
      else onOpen();
    };
    requestAnimationFrame(frame);
  }

  // ---- Dragging. Up and down is left to the page (touch-action in style.css). ----
  let drag = null;
  let dragged = false;
  root.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary || e.button) return;
    drag = { x: e.clientX, turn };
    dragged = false;
  });
  root.addEventListener('pointermove', (e) => {
    if (!drag || !e.isPrimary) return;
    const moved = e.clientX - drag.x;
    if (!dragged) {
      if (Math.abs(moved) < 8) return;
      dragged = true;
      root.setPointerCapture(e.pointerId);
    }
    const next = drag.turn + (moved / root.clientWidth) * 1.6;
    turn = Math.max(-MAX_TURN, Math.min(MAX_TURN, next));
    draw();
  });
  for (const type of ['pointerup', 'pointercancel', 'pointerleave']) {
    root.addEventListener(type, () => (drag = null));
  }

  root.addEventListener('pointerover', (e) => {
    if (e.pointerType !== 'mouse' || drag) return;
    onHover?.(e.target.closest('.tooth')?.dataset.tooth ?? null);
  });
  root.addEventListener('pointerleave', () => onHover?.(null));

  // ---- Tapping. The nearest tooth wins, so a fingertip need not be exact. ----
  root.addEventListener('click', (e) => {
    if (dragged) {
      dragged = false;
      return;
    }
    let best = e.target.closest('.tooth')?.dataset.tooth;
    if (!best) {
      let nearest = root.clientWidth * 0.1;
      for (const [id, el] of teeth) {
        const box = el.getBoundingClientRect();
        const away = Math.hypot(
          e.clientX - (box.left + box.width / 2),
          e.clientY - (box.top + box.height / 2),
        );
        if (away < nearest) [nearest, best] = [away, id];
      }
    }
    if (best) onChoose(best);
  });

  // ---- Keyboard ----
  root.addEventListener('keydown', (e) => {
    const id = e.target.closest('.tooth')?.dataset.tooth;
    if (!id) return;
    const row = upperRow.includes(id) ? upperRow : lowerRow;
    const i = row.indexOf(id);
    const next = {
      ArrowLeft: row[(i + 13) % 14],
      ArrowRight: row[(i + 1) % 14],
      ArrowUp: upperRow[i],
      ArrowDown: lowerRow[i],
      ' ': id,
      Enter: id,
    }[e.key];
    if (!next) return;
    e.preventDefault();
    onChoose(next);
    teeth.get(next).focus();
  });

  draw();
  select(chosen);
  return {
    select,
    point: () => null, // the name rests between the jaws instead of beside its tooth
    setOpen(amount) {
      open = SHUT + (1 - SHUT) * amount;
      draw();
    },
  };
}
