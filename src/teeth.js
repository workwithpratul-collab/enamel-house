// 28 teeth, numbered the way dentists do: first digit is the quarter, second is the tooth.
// Left and right are the patient's own.
const QUARTERS = { 1: 'Upper right', 2: 'Upper left', 3: 'Lower left', 4: 'Lower right' };
const KINDS = [
  'central incisor',
  'lateral incisor',
  'canine',
  'first premolar',
  'second premolar',
  'first molar',
  'second molar',
];

export const NOT_SURE = 'not-sure';

export const groups = Object.entries(QUARTERS).map(([quarter, label]) => ({
  label,
  teeth: KINDS.map((kind, i) => ({ id: `t${quarter}${i + 1}`, name: `${label} ${kind}` })),
}));

const names = new Map(groups.flatMap((g) => g.teeth.map((t) => [t.id, t.name])));

export const toothName = (id) => (id === NOT_SURE ? 'Not sure which tooth' : names.get(id) ?? '');

// The order teeth appear on screen, left to right, for a mouth facing the visitor.
const row = (right, left) => [
  ...[7, 6, 5, 4, 3, 2, 1].map((n) => `t${right}${n}`),
  ...[1, 2, 3, 4, 5, 6, 7].map((n) => `t${left}${n}`),
];
export const upperRow = row(1, 2);
export const lowerRow = row(4, 3);
