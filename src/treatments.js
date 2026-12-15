// What each treatment is, in words. Prices and visits live in config.js.
// All medical text here is to be checked by the clinic's dentist.

// The three shown on the treatment stage. `at` is where a stage starts on the slider, 0 to 1.
// `rest` is where the short opening leaves it.
export const scenes = {
  align: {
    name: 'Teeth alignment',
    page: './teeth-alignment.html',
    rest: 0.3,
    stages: [
      { at: 0, name: 'Before', text: 'Front teeth are turned and crowded.' },
      { at: 0.12, name: 'Moving', text: 'Each tooth moves a little at a time, in a planned order.' },
      { at: 0.62, name: 'Nearly there', text: 'The last small turns bring the edges into line.' },
      { at: 0.95, name: 'Aligned', text: 'A retainer then holds the teeth in place.' },
    ],
  },
  implant: {
    name: 'Implant',
    page: './implants.html',
    rest: 0.4,
    stages: [
      { at: 0, name: 'The gap', text: 'One molar is missing.' },
      { at: 0.12, name: 'The post', text: 'A small titanium post goes where the root used to be.' },
      {
        at: 0.5,
        name: 'Healing',
        text: 'The gum closes while the bone holds the post. This stage takes the longest.',
      },
      { at: 0.7, name: 'The connector', text: 'A connector joins the post to the new tooth.' },
      { at: 0.84, name: 'The new tooth', text: 'A crown, shaped to match, completes the bite.' },
    ],
  },
  root: {
    name: 'Root canal',
    page: './root-canal.html',
    rest: 0.4,
    stages: [
      { at: 0, name: 'Open', text: 'Once the tooth is numb, a small opening is made in the top.' },
      { at: 0.28, name: 'Clean', text: 'The soft tissue inside is removed and the canals are washed.' },
      { at: 0.54, name: 'Fill', text: 'The clean canals are filled and sealed.' },
      { at: 0.8, name: 'Crown', text: 'A crown covers the tooth so it can take the force of chewing.' },
    ],
  },
};

export const stageAt = (mode, p) => scenes[mode].stages.findLast((s) => p >= s.at);

// The six on the price list, in the order they are shown. `teeth` light up on the small mouth.
const every = (quarters, numbers) => quarters.flatMap((q) => numbers.map((n) => `t${q}${n}`));
export const treatments = [
  {
    id: 'cleaning',
    name: 'Cleaning',
    about: 'Hardened plaque comes off every tooth, above and just under the gum line.',
    where: 'All your teeth.',
    teeth: every([1, 2, 3, 4], [1, 2, 3, 4, 5, 6, 7]),
  },
  {
    id: 'filling',
    name: 'Filling',
    about: 'The damaged part of the tooth is removed and the space is filled in a matching colour.',
    where: 'One tooth, often at the back where food gets stuck.',
    teeth: ['t46'],
  },
  {
    id: 'root',
    name: 'Root canal',
    about: 'The inside of the tooth is cleaned and sealed, so the tooth can stay.',
    where: 'One tooth. Most need a crown afterwards.',
    teeth: ['t36'],
    page: './root-canal.html',
  },
  {
    id: 'crown',
    name: 'Crown',
    about: 'A cover made to fit over a weak or broken tooth.',
    where: 'One tooth, shaped to match the ones beside it.',
    teeth: ['t25'],
  },
  {
    id: 'implant',
    name: 'Implant',
    about: 'A titanium post in the bone, with a new tooth on top.',
    where: 'One gap. The teeth beside it are left alone.',
    teeth: ['t36'],
    page: './implants.html',
  },
  {
    id: 'align',
    name: 'Teeth alignment',
    about: 'Braces or clear aligners move crowded or turned teeth into line.',
    where: 'Mostly the front teeth, though the whole bite is planned.',
    teeth: every([1, 2, 3, 4], [1, 2, 3, 4]),
    page: './teeth-alignment.html',
  },
];
