// The treatments as flat drawings, for when 3D is not available.
// Same calls as treatments3d.js: show a treatment, then move it from 0 to 1.
const clamp = (x) => Math.max(0, Math.min(1, x));
const part = (p, a, b) => {
  const x = clamp((p - a) / (b - a));
  return x * x * (3 - 2 * x);
};

// A front tooth seen from the front, hanging down from 0,0.
const front = (w, h) =>
  `M${-w * 0.36} ${-h * 0.12}Q0 ${-h * 0.3} ${w * 0.36} ${-h * 0.12}Q${w * 0.5} ${h * 0.4} ${w * 0.47} ${h * 0.86}Q${w * 0.42} ${h} ${w * 0.2} ${h}H${-w * 0.2}Q${-w * 0.42} ${h} ${-w * 0.47} ${h * 0.86}Q${-w * 0.5} ${h * 0.4} ${-w * 0.36} ${-h * 0.12}Z`;

// Width, height, then how far each one starts out of line: across, down, turned.
const UPPER = [
  [40, 78, 10, 8, 9], [44, 92, 14, -12, -14], [40, 80, 16, 15, 16], [52, 96, 4, -6, -9],
  [52, 96, -6, 7, 7], [40, 80, -14, -10, -15], [44, 92, -15, 10, 12], [40, 78, -8, -6, -7],
];
const LOWER = [
  [38, 66, 8, -5, 8], [40, 78, 13, 9, -13], [33, 70, 12, -12, 18], [31, 68, 5, 8, -12],
  [31, 68, -4, -9, 11], [33, 70, -11, 10, -17], [40, 78, -13, -7, 10], [38, 66, -5, 5, -6],
];

function row(teeth, up) {
  const total = teeth.reduce((sum, [w]) => sum + w, 0);
  let x = -total / 2;
  return teeth
    .map(([w, h, dx, dy, turn], i) => {
      const at = x + w / 2;
      x += w;
      return `<g data-tooth="${at},${dx},${dy},${turn},${Math.abs(i - 3.5) - 0.5},${up}"><path class="enamel" d="${front(w * 0.96, h)}"/></g>`;
    })
    .join('');
}

const MOLAR =
  'M-58 -8C-66 -52 -52 -78 -30 -72Q0 -60 30 -72C52 -78 66 -52 58 -8C54 40 50 96 36 128C28 140 20 130 18 112C14 78 10 46 0 44C-10 46 -14 78 -18 112C-20 130 -28 140 -36 128C-50 96 -54 40 -58 -8Z';
const CROWN = 'M-58 -8C-66 -52 -52 -78 -30 -72Q0 -60 30 -72C52 -78 66 -52 58 -8Q0 10 -58 -8Z';
const SPACE =
  'M-30 -26Q0 -40 30 -26Q38 -8 36 20C36 60 34 92 28 116C22 92 22 56 14 18Q0 6 -14 18C-22 56 -22 92 -28 116C-34 92 -36 60 -36 20Q-38 -8 -30 -26Z';

const DRAWINGS = {
  align: {
    box: '-200 -130 400 260',
    body: `<path class="flat-gum" d="M-190 -66Q0 -150 190 -66V-128Q0 -190 -190 -128Z"/><path class="flat-gum" d="M-178 72Q0 150 178 72V128Q0 190 -178 128Z"/>${row(UPPER, 1)}${row(LOWER, -1)}`,
    move(root, p) {
      for (const el of root.querySelectorAll('[data-tooth]')) {
        const [x, dx, dy, turn, order, up] = el.dataset.tooth.split(',').map(Number);
        const left = 1 - part(p, 0.1 + order * 0.07, 0.75 + order * 0.07);
        const y = up > 0 ? -88 + (x / 190) ** 2 * 16 : 92 - (x / 190) ** 2 * 14;
        el.setAttribute(
          'transform',
          `translate(${x + dx * left} ${y + dy * left}) rotate(${turn * left}) scale(1 ${up})`,
        );
      }
    },
  },
  implant: {
    box: '-200 -130 400 300',
    body: `
      <g transform="translate(-134 0)"><path class="enamel" d="${MOLAR}"/></g>
      <g transform="translate(134 0)"><path class="enamel" d="${MOLAR}"/></g>
      <path class="flat-gum" data-gum d="M-200 14Q-134 -4 -76 14Q0 34 76 14Q134 -4 200 14V170H-200Z"/>
      <g data-post><path class="metal" d="M-17 24H17L12 120Q0 136 -12 120Z"/><path class="metal-line" d="M-19 42L18 34M-18 58L17 50M-17 74L16 66M-15 90L14 82M-13 106L12 98"/></g>
      <path class="metal" data-joint d="M-14 24L-18 8L-10 -24H10L18 8L14 24Z"/>
      <path class="enamel" data-crown d="${CROWN}"/>`,
    move(root, p) {
      const at = (name, show, y) => {
        const el = root.querySelector(`[data-${name}]`);
        el.style.display = show ? '' : 'none';
        el.setAttribute('transform', `translate(0 ${y})`);
      };
      at('post', p > 0.05, -(1 - part(p, 0.12, 0.48)) * 190);
      at('joint', p > 0.67, -(1 - part(p, 0.68, 0.8)) * 130);
      at('crown', p > 0.82, -(1 - part(p, 0.83, 0.97)) * 120);
      root.querySelector('[data-gum]').style.opacity =
        1 - 0.5 * part(p, 0.04, 0.16) + 0.5 * part(p, 0.9, 1);
    },
  },
  root: {
    box: '-150 -130 300 290',
    body: `
      <defs><clipPath id="space"><path d="${SPACE}"/></clipPath></defs>
      <path class="enamel" d="${MOLAR}"/>
      <path class="dentine" d="M-46 -10C-52 -42 -42 -60 -26 -56Q0 -46 26 -56C42 -60 52 -42 46 -10C43 38 42 90 33 118C28 124 24 116 23 100C20 64 12 34 0 33C-12 34 -20 64 -23 100C-24 116 -28 124 -33 118C-42 90 -43 38 -46 -10Z"/>
      <g clip-path="url(#space)"><rect class="hollow" x="-60" y="-60" width="120" height="200"/>
        <rect class="tissue" data-tissue x="-60" width="120" height="200"/>
        <rect class="filling" data-fill x="-60" width="120" height="220"/></g>
      <rect class="hollow" data-way x="-11" y="-66" width="22"/>
      <rect class="filling" data-plug x="-11" width="22"/>
      <path class="enamel" data-crown d="${CROWN}"/>`,
    move(root, p) {
      const el = (name) => root.querySelector(`[data-${name}]`);
      el('way').setAttribute('height', 42 * part(p, 0.03, 0.24));
      el('tissue').setAttribute('y', -60 + 190 * part(p, 0.3, 0.5));
      const level = 120 - 186 * part(p, 0.56, 0.77);
      el('fill').setAttribute('y', level);
      el('plug').setAttribute('y', Math.max(level, -66));
      el('plug').setAttribute('height', Math.max(0, -24 - Math.max(level, -66)));
      el('crown').style.display = p > 0.8 ? '' : 'none';
      const lift = (1 - part(p, 0.81, 0.96)) * 120;
      el('crown').setAttribute('transform', `translate(0 ${-lift}) scale(1.08)`);
    },
  },
};

export function createTreatments2d(host) {
  let drawing = null;
  let root = null;
  return {
    isReady: () => true,
    show(mode, at) {
      drawing = DRAWINGS[mode];
      host.innerHTML = `<svg class="treatment2d" viewBox="${drawing.box}" aria-hidden="true">${drawing.body}</svg>`;
      root = host.firstChild;
      drawing.move(root, at);
    },
    set(to) {
      drawing?.move(root, to);
    },
    whenReady: (callback) => callback(),
  };
}
