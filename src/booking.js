// The booking steps. Answers live in memory only: nothing is stored, and nothing
// is sent until the visitor opens WhatsApp themselves.
import { config } from './config.js';
import { toothName, NOT_SURE } from './teeth.js';
import {
  FEELINGS,
  DURATIONS,
  STEPS,
  freeDays,
  timeLabel,
  readName,
  readIndianMobile,
  furthestStep,
  answerRows,
  buildMessage,
  dialable,
  whatsappLink,
} from './booking-logic.js';

const h = (tag, props = {}, ...children) => {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (key.startsWith('on')) el.addEventListener(key.slice(2), value);
    else if (value === true) el.setAttribute(key, '');
    else if (value !== false && value != null) el.setAttribute(key, value);
  }
  el.append(...children.filter((c) => c != null));
  return el;
};

const heading = (text) => h('h2', { tabindex: -1 }, text);

const choice = (label, isChosen, onclick, extra) =>
  h(
    'button',
    { class: 'choice', type: 'button', 'aria-pressed': String(isChosen), onclick },
    label,
    extra,
  );

// navigator.clipboard is missing on plain http, which is how a phone opens the dev server.
async function copy(text) {
  try {
    await navigator.clipboard.writeText(text.value);
    return true;
  } catch {
    text.focus();
    text.select();
    return document.execCommand('copy');
  }
}

export function createBooking(panel, { onBack, onStep, onChangeTooth }) {
  const answers = { tooth: null, feel: '', since: '', flags: '', slot: 0, name: '', phone: '' };
  let dayShown = 0;

  // Shown when the visitor comes back to a question they have already answered.
  const onward = (step) =>
    furthestStep(answers) > step
      ? h(
          'button',
          { class: 'button button-main', type: 'button', onclick: () => onStep(step + 1) },
          'Continue',
        )
      : null;

  const question = (step, title, key, options) => [
    heading(title),
    h(
      'div',
      { class: 'choices' },
      ...options.map((option) =>
        choice(option, answers[key] === option, () => {
          answers[key] = option;
          onStep(step + 1);
        }),
      ),
    ),
    onward(step),
  ];

  function urgent() {
    const number = dialable(config.phoneNumber);
    return [
      heading('Please call us now.'),
      number
        ? h('a', { class: 'button button-main', href: `tel:+${number}` }, `Call +${number}`)
        : h('p', { class: 'note' }, 'Add the clinic phone number in config.js'),
      h(
        'p',
        { class: 'lead' },
        'Trouble breathing or swallowing needs emergency care. If you have either one, call 112.',
      ),
      h('a', { class: 'button button-line', href: 'tel:112' }, 'Call 112'),
    ];
  }

  function times() {
    const days = freeDays(config);
    const chosenDay = days.findIndex((d) => d.slots.includes(answers.slot));
    if (chosenDay < 0) answers.slot = 0; // the time has passed while the page sat open
    dayShown = chosenDay >= 0 ? chosenDay : Math.min(dayShown, Math.max(days.length - 1, 0));

    const list = h('div', { class: 'times', role: 'group', 'aria-label': 'Time' });
    const dayButtons = days.map((day, i) =>
      choice(
        day.weekday,
        i === dayShown,
        () => {
          dayShown = i;
          showDay();
        },
        h('span', { class: 'date' }, day.date),
      ),
    );
    function showDay() {
      dayButtons.forEach((b, i) => b.setAttribute('aria-pressed', String(i === dayShown)));
      list.replaceChildren(
        ...(days[dayShown]?.slots ?? []).map((slot) =>
          choice(timeLabel(slot), slot === answers.slot, () => {
            answers.slot = slot;
            onStep(4);
          }),
        ),
      );
    }
    showDay();
    return [
      heading('When would you like to come in?'),
      h('div', { class: 'days', role: 'group', 'aria-label': 'Day' }, ...dayButtons),
      list,
      days.length
        ? null
        : h('p', { class: 'note' }, 'Add opening times and sample slots in config.js'),
      onward(3),
    ];
  }

  const summaryList = (extra = []) =>
    h(
      'dl',
      { class: 'summary' },
      ...[...answerRows(answers), ...extra].map(([label, value]) =>
        h('div', {}, h('dt', {}, label), h('dd', {}, value)),
      ),
    );

  function formRow(key, label, read, attributes) {
    const error = h('p', { class: 'error', id: `${key}-error` });
    const check = () => {
      const problem = read(input.value).error;
      error.textContent = problem ?? '';
      if (problem) input.setAttribute('aria-invalid', 'true');
      else input.removeAttribute('aria-invalid');
      return !problem;
    };
    const input = h('input', {
      class: 'field',
      id: key,
      name: key,
      required: true,
      'aria-describedby': `${key}-error`,
      ...attributes,
      oninput: () => {
        answers[key] = input.value;
        if (input.hasAttribute('aria-invalid')) check();
      },
    });
    input.value = answers[key];
    return {
      input,
      check,
      el: h('div', {}, h('label', { class: 'label', for: key }, label), input, error),
    };
  }

  function details() {
    const rows = [
      formRow('name', 'Your name', readName, { autocomplete: 'name', maxlength: 60 }),
      formRow('phone', 'Mobile number', readIndianMobile, {
        type: 'tel',
        autocomplete: 'tel',
        maxlength: 20,
      }),
    ];
    const onsubmit = (e) => {
      e.preventDefault();
      const wrong = rows.filter((row) => !row.check());
      if (wrong.length) wrong[0].input.focus();
      else onStep(5);
    };
    return [
      heading('Who is coming in?'),
      summaryList(),
      h(
        'form',
        { novalidate: true, onsubmit },
        ...rows.map((row) => row.el),
        h('button', { class: 'button button-main', type: 'submit' }, 'Check my booking'),
      ),
    ];
  }

  function summary() {
    const message = buildMessage(config.clinicName, answers);
    const link = whatsappLink(config.whatsappNumber, message);
    const top = [
      heading('Is this right?'),
      summaryList([
        ['Name', readName(answers.name).value],
        ['Phone', readIndianMobile(answers.phone).value],
      ]),
    ];
    if (link) {
      return [
        ...top,
        h(
          'a',
          { class: 'button button-main', href: link, target: '_blank', rel: 'noopener' },
          'Send on WhatsApp',
        ),
        h(
          'p',
          {},
          'WhatsApp opens with this message written for you. Press send there, and we will reply to confirm your time.',
        ),
      ];
    }

    const text = h('textarea', {
      class: 'field message',
      id: 'message',
      readonly: true,
      rows: message.split('\n').length + 3,
    });
    text.value = message;
    const status = h('p', { role: 'status' });
    const onclick = async () => {
      status.textContent = (await copy(text))
        ? 'Copied.'
        : 'This browser blocked copying. The message is selected, so you can copy it yourself.';
    };
    return [
      ...top,
      h('div', {}, h('label', { class: 'label', for: 'message' }, 'Your WhatsApp message'), text),
      h('button', { class: 'button button-main', type: 'button', onclick }, 'Copy message'),
      status,
      h(
        'p',
        { class: 'note' },
        'Add the clinic WhatsApp number in config.js to show “Send on WhatsApp” here.',
      ),
    ];
  }

  const screens = [
    () => question(0, 'What does it feel like?', 'feel', FEELINGS),
    () => question(1, 'How long has it been there?', 'since', DURATIONS),
    () =>
      question(
        2,
        'Do you have facial swelling, fever, or trouble swallowing or breathing?',
        'flags',
        ['No', 'Yes', 'Not sure'],
      ),
    () => (answers.flags === 'No' ? times() : urgent()),
    details,
    summary,
  ];

  const toothLabel = h('p', { class: 'tooth-name' });

  return {
    setTooth(id) {
      answers.tooth = id;
      toothLabel.textContent = toothName(id);
      toothLabel.classList.toggle('is-chosen', id !== NOT_SURE);
    },

    // Shows the step asked for, or the furthest one the answers allow.
    show(wanted, { focus = true } = {}) {
      const step = Math.min(wanted, furthestStep(answers));
      const stopped = step === 3 && answers.flags !== 'No';
      const progress = h(
        'div',
        { class: 'progress' },
        h('p', {}, `Step ${step + 1} of ${STEPS.length}`),
        h(
          'div',
          { class: 'bars', 'aria-hidden': 'true' },
          ...STEPS.map((_, i) => h('span', { class: i <= step ? 'done' : null })),
        ),
      );
      const content = screens[step]().filter(Boolean);
      panel.replaceChildren(
        h(
          'div',
          { class: 'booking-inner' },
          h(
            'div',
            { class: 'booking-top' },
            h('button', { class: 'button button-line', type: 'button', onclick: onBack }, 'Back'),
            stopped ? null : progress,
          ),
          h(
            'div',
            { class: 'booking-tooth' },
            toothLabel,
            h(
              'button',
              { class: 'button button-quiet', type: 'button', onclick: onChangeTooth },
              'Change tooth',
            ),
          ),
          ...content,
        ),
      );
      if (focus) panel.querySelector('h2').focus({ preventScroll: true });
      return step;
    },
  };
}
