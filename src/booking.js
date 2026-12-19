// The booking: a layer on top of the page, so the visitor never loses their place.
// Answers live in memory only: nothing is stored, and nothing is sent until the
// visitor opens WhatsApp themselves.
import { config } from './config.js';
import { toothName, NOT_SURE } from './teeth.js';
import { trapFocus } from './focus.js';
import { drawTooth } from './mouth2d.js';
import { copy, h, calm, lockPage, EASE } from './dom.js';
import {
  FEELINGS,
  NO_PAIN,
  DURATIONS,
  stepsFor,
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

const PICK_MS = calm ? 0 : 140; // an answer is seen to be chosen before the next question

const heading = (text) => h('h2', { tabindex: -1 }, text);

const choice = (label, isChosen, onclick, extra) =>
  h(
    'button',
    { class: 'choice', type: 'button', 'aria-pressed': String(isChosen), onclick },
    label,
    extra,
  );

// onOpen and onClose let the page move the mouth in and out of the booking.
export function createBooking({ onOpen, onClose, onChangeTooth }) {
  const dialog = document.getElementById('booking');
  const panel = document.getElementById('booking-panel');
  trapFocus(dialog);
  const answers = {
    tooth: null, treatment: '', feel: '', since: '', flags: '', slot: 0, name: '', phone: '',
  };
  let dayShown = 0;
  let picking = 0;

  // Marks the pressed answer, then moves on.
  function pick(e, next) {
    const pressed = e.currentTarget;
    for (const b of pressed.parentElement.children) {
      b.setAttribute('aria-pressed', String(b === pressed));
    }
    clearTimeout(picking);
    picking = setTimeout(() => go(next), PICK_MS);
  }

  // ---- The screens ----
  // Every question and the emergency advice: to be checked by the clinic's dentist.

  // Shown when the visitor comes back to a question they have already answered.
  const onward = (step) =>
    furthestStep(answers) > step
      ? h(
          'button',
          { class: 'button button-main', type: 'button', onclick: () => go(step + 1) },
          'Continue',
        )
      : null;

  const question = (step, title, key, options) => [
    heading(title),
    h(
      'div',
      { class: 'choices' },
      ...options.map((option) =>
        choice(option, answers[key] === option, (e) => {
          answers[key] = option;
          pick(e, step + 1);
        }),
      ),
    ),
    onward(step),
  ];

  function urgent() {
    const number = dialable(config.phoneNumber);
    return [
      heading(number ? 'Please call us now.' : 'Please see a dentist today.'),
      number
        ? h('a', { class: 'button button-main', href: `tel:+${number}` }, `Call +${number}`)
        : null,
      h(
        'p',
        { class: 'lead' },
        'Trouble breathing or swallowing needs emergency care. If you have either one, call 112.',
      ),
      h('a', { class: 'button button-line', href: 'tel:112' }, 'Call 112'),
    ];
  }

  function times(step) {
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
          choice(timeLabel(slot), slot === answers.slot, (e) => {
            answers.slot = slot;
            pick(e, step + 1);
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
        ? h('p', {}, 'These are sample times. The clinic adds its real ones.')
        : h('p', { class: 'note' }, 'There are no free times to show right now.'),
      onward(step),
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

  function details(step) {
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
      else go(step + 1);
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
    const hasTooth = !answers.treatment && answers.tooth !== NOT_SURE;
    const top = [
      h(
        'div',
        { class: 'ready' },
        hasTooth ? drawTooth(answers.tooth) : null,
        heading('Your message is ready.'),
      ),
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
    ];
  }

  const screens = {
    feel: (step) =>
      question(
        step,
        'What does it feel like?',
        'feel',
        answers.treatment ? [NO_PAIN, ...FEELINGS] : FEELINGS,
      ),
    since: (step) => question(step, 'How long has it been there?', 'since', DURATIONS),
    flags: (step) =>
      question(
        step,
        'Do you have facial swelling, fever, or trouble swallowing or breathing?',
        'flags',
        ['No', 'Yes', 'Not sure'],
      ),
    time: (step) => (answers.flags === 'No' ? times(step) : urgent()),
    details,
    summary,
  };

  // ---- Drawing a step ----
  let step = null; // null while the booking is closed

  function subject() {
    const name = answers.treatment || toothName(answers.tooth);
    const known = answers.treatment || answers.tooth !== NOT_SURE;
    const marked = known && !answers.treatment && stepsFor(answers)[step] !== 'summary'; // there it is shown large
    return h(
      'div',
      { class: 'booking-subject' },
      h('p', { class: 'booking-name' }, marked ? drawTooth(answers.tooth) : null, name),
      answers.treatment
        ? null
        : h('p', { class: 'booking-hint' }, 'Tap another tooth to change it.'),
      answers.treatment
        ? null
        : h(
            'button',
            { class: 'button button-quiet booking-change', type: 'button', onclick: change },
            'Change tooth',
          ),
    );
  }

  // Shows the step asked for, or the furthest one the answers allow.
  function draw(wanted, { focus = true } = {}) {
    clearTimeout(picking);
    const before = step;
    step = Math.min(wanted, furthestStep(answers));
    const steps = stepsFor(answers);
    const stopped = steps[step] === 'time' && answers.flags !== 'No';
    panel.replaceChildren(
      h(
        'div',
        { class: 'booking-head' },
        h(
          'div',
          { class: 'booking-top' },
          h(
            'button',
            { class: 'button button-line', type: 'button', onclick: () => history.back() },
            'Back',
          ),
          stopped ? null : h('p', { class: 'progress-text' }, `Step ${step + 1} of ${steps.length}`),
          h('button', { class: 'button button-quiet', type: 'button', onclick: close }, 'Close'),
        ),
        stopped
          ? null
          : h(
              'div',
              { class: 'bars', 'aria-hidden': 'true' },
              ...steps.map((_, i) => h('span', { class: i <= step ? 'done' : null })),
            ),
        subject(),
      ),
      h('div', { class: 'booking-body' }, ...screens[steps[step]](step).filter(Boolean)),
    );
    if (before !== null && before !== step) slide(step > before ? 1 : -1, steps[step] === 'summary');
    if (focus) {
      panel.scrollTop = 0;
      panel.querySelector('h2').focus({ preventScroll: true });
    }
  }

  // The next question comes in from the right, an earlier one from the left. The last
  // screen settles instead: first the tooth, then the answers, one under the other.
  function slide(way, isLast) {
    if (calm) return;
    const body = panel.querySelector('.booking-body');
    const enter = (el, from, duration, delay = 0) =>
      el?.animate(
        { opacity: [0, 1], transform: [from, 'none'] },
        { duration, delay, easing: EASE, fill: 'backwards' },
      );
    if (!isLast) return enter(body, `translateX(${way * 24}px)`, 220);
    enter(body.querySelector('.ready .one-tooth'), 'scale(1.18)', 420);
    body.querySelectorAll('.summary > div').forEach((row, i) => {
      enter(row, 'translateY(8px)', 300, 80 + i * 45);
    });
  }

  // ---- Opening, moving and closing ----
  // Each step is a browser history entry, so a phone's own back button works too.
  const session = String(Date.now());
  let origin = null;
  let unlock = null;
  let afterClose = null;

  function show(state) {
    const open = state?.session === session && state.step != null;
    if (!open) {
      if (dialog.open) dialog.close();
      return;
    }
    const opening = !dialog.open;
    if (opening) {
      unlock = lockPage();
      dialog.showModal();
    }
    draw(state.step);
    if (opening) {
      onOpen(answers);
      openFrom(origin);
    }
  }

  function go(next) {
    const depth = (history.state?.session === session ? history.state.depth : 0) + 1;
    const state = { session, step: next, depth };
    history.pushState(state, '');
    show(state);
  }

  const close = () => history.go(-(history.state?.depth ?? 1));

  function change() {
    afterClose = onChangeTooth;
    close();
  }

  dialog.addEventListener('cancel', (e) => {
    e.preventDefault();
    close();
  });
  dialog.addEventListener('close', () => {
    step = null;
    clearTimeout(picking);
    unlock?.();
    unlock = null;
    onClose();
    afterClose?.();
    afterClose = null;
    // A second Escape can close a dialog without asking first.
    if (history.state?.session === session && history.state.depth) close();
  });

  // Entries left over from before a reload have no answers behind them, so they stay closed.
  addEventListener('popstate', (e) => show(e.state));

  // The booking surface grows out of the chosen tooth, or the button that was pressed.
  function openFrom(at) {
    if (calm || !at) return;
    const box = panel.getBoundingClientRect();
    const x = at.x - box.left;
    const y = at.y - box.top;
    const reach = Math.hypot(Math.max(x, box.width - x), Math.max(y, box.height - y));
    panel.animate(
      { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${reach}px at ${x}px ${y}px)`] },
      { duration: 480, easing: EASE },
    );
  }

  return {
    // `about` is { tooth } or { treatment }, and `from` is a point on the screen.
    open(about, from) {
      answers.treatment = about.treatment ?? '';
      if (about.tooth) answers.tooth = about.tooth;
      if (!answers.treatment && answers.feel === NO_PAIN) answers.feel = '';
      origin = from;
      go(0);
    },
    setTooth(id) {
      answers.tooth = id;
      // On a laptop the mouth stays beside the booking, so the tooth can change at any step.
      if (step !== null && !answers.treatment) draw(step, { focus: false });
    },
  };
}
