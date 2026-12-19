// Booking rules with no page code in them, so they can be tested on their own.
import { toothName, NOT_SURE } from './teeth.js';

// The answers a patient can give: to be checked by the clinic's dentist.
export const FEELINGS = [
  'Sharp',
  'Dull',
  'Sensitive to hot or cold',
  'Broken',
  'Something else',
  'Not sure',
];
// Someone booking a treatment may have nothing that hurts.
export const NO_PAIN = 'No pain';
export const DURATIONS = ['Today', 'A few days', 'Weeks', 'Not sure'];

// ---- Times ----
// The clinic runs on Indian time, whatever the visitor's phone is set to.
const IST = 330 * 60000;
const DAY = 86400000;
const minutes = (hhmm) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};
const format = (ms, options) =>
  new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', ...options }).format(ms);

export const timeLabel = (ms) =>
  format(ms, { hour: 'numeric', minute: '2-digit', hour12: true }).toLowerCase();
export const slotLabel = (ms) =>
  `${format(ms, { weekday: 'long' })} ${format(ms, { day: 'numeric' })} ${format(ms, { month: 'long' })}, ${timeLabel(ms)}`;

export function freeDays({ openingTimes, sampleSlots }, now = Date.now()) {
  const midnight = Math.floor((now + IST) / DAY) * DAY - IST;
  const earliest = now + sampleSlots.minutesNotice * 60000;
  const days = [];
  for (let i = 0; i < 60 && days.length < sampleSlots.daysToShow; i++) {
    const start = midnight + i * DAY;
    const hours = openingTimes[new Date(start + IST).getUTCDay()];
    if (!hours) continue;
    // Keyed to the date, so a day keeps the same times however long the page stays open.
    const row = sampleSlots.rows[Math.round((start + IST) / DAY) % sampleSlots.rows.length];
    const slots = row
      .filter((t) => minutes(t) >= minutes(hours.open) && minutes(t) < minutes(hours.close))
      .map((t) => start + minutes(t) * 60000)
      .filter((t) => t >= earliest);
    if (!slots.length) continue;
    days.push({
      weekday: i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : format(start, { weekday: 'long' }),
      date: `${format(start, { day: 'numeric' })} ${format(start, { month: 'short' })}`,
      slots,
    });
  }
  return days;
}

// "Monday to Friday", "10 am to 8 pm": days in a row with the same times share a line.
export function openingRows(openingTimes) {
  const clock = (hhmm) => {
    const [h, m] = hhmm.split(':').map(Number);
    return `${h % 12 || 12}${m ? `:${String(m).padStart(2, '0')}` : ''} ${h < 12 ? 'am' : 'pm'}`;
  };
  const names = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const rows = [];
  for (const i of [1, 2, 3, 4, 5, 6, 0]) {
    const hours = openingTimes[i];
    const time = hours ? `${clock(hours.open)} to ${clock(hours.close)}` : 'Closed';
    const last = rows.at(-1);
    if (last?.time === time) last.to = names[i];
    else rows.push({ from: names[i], to: names[i], time });
  }
  return rows.map(({ from, to, time }) => [from === to ? from : `${from} to ${to}`, time]);
}

// ---- Money ----
export const rupees = (amount) => `₹${amount.toLocaleString('en-IN')}`;
export const priceRange = ({ from, to }) => `${rupees(from)} to ${rupees(to)}`;

// ---- Name and phone ----
export function readIndianMobile(text) {
  let digits = text.replace(/\D/g, '');
  if (!digits) return { error: 'Enter your mobile number.' };
  if (/[a-z]/i.test(text)) return { error: 'Use numbers only, like 98765 43210.' };
  if (digits.length === 14 && digits.startsWith('0091')) digits = digits.slice(4);
  else if (digits.length === 12 && digits.startsWith('91')) digits = digits.slice(2);
  else if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);
  if (digits.length !== 10) {
    return { error: `A mobile number has 10 digits. This one has ${digits.length}.` };
  }
  if (!/^[6-9]/.test(digits)) {
    return { error: 'Indian mobile numbers start with 6, 7, 8 or 9. Please check yours.' };
  }
  return { value: `+91 ${digits.slice(0, 5)} ${digits.slice(5)}` };
}

export const readName = (text) => {
  const value = text.trim().replace(/\s+/g, ' ');
  return /\p{L}/u.test(value) ? { value } : { error: 'Enter your name.' };
};

// ---- How far the visitor may go ----
const STEPS = ['feel', 'since', 'flags', 'time', 'details', 'summary'];

// With no pain there is no "how long has it been there?" to ask.
export const stepsFor = (a) => (a.feel === NO_PAIN ? STEPS.filter((s) => s !== 'since') : STEPS);

// The furthest step the answers allow. Anything but a clear "No" to the safety
// question stops at the time step, where the page asks them to call instead.
export function furthestStep(a, now = Date.now()) {
  const done = {
    feel: a.feel,
    since: a.since,
    flags: a.flags,
    time: a.flags === 'No' && a.slot > now,
    details: !readName(a.name).error && !readIndianMobile(a.phone).error,
  };
  const steps = stepsFor(a);
  const next = steps.findIndex((s) => !done[s]);
  return next < 0 ? steps.length - 1 : next;
}

// ---- The message ----
export function answerRows(a) {
  return [
    a.treatment
      ? ['Treatment', a.treatment]
      : ['Tooth', a.tooth === NOT_SURE ? 'Not sure' : toothName(a.tooth)],
    ['Feels', a.feel],
    ...(a.feel === NO_PAIN ? [] : [['Since', a.since]]),
    ['Swelling, fever, or trouble swallowing or breathing', a.flags],
    ['Time', slotLabel(a.slot)],
  ];
}

export function buildMessage(clinicName, a) {
  const rows = [
    ...answerRows(a),
    ['Name', readName(a.name).value],
    ['Phone', readIndianMobile(a.phone).value],
  ];
  return [
    `Hello ${clinicName}, I would like to book a visit.`,
    '',
    ...rows.map(([label, value]) => `${label}: ${value}`),
  ].join('\n');
}

// Digits with country code, or '' when the number in config.js is missing or can't be right.
export function dialable(number) {
  const digits = String(number ?? '').replace(/\D/g, '').replace(/^0+/, '');
  if (digits.length === 10) return `91${digits}`;
  return digits.length > 10 && digits.length <= 15 ? digits : '';
}

// The clinic's contact buttons. A number that is missing leaves its button out.
export function contactLinks({ clinicName, phoneNumber, whatsappNumber }) {
  const phone = dialable(phoneNumber);
  const whatsapp = whatsappLink(whatsappNumber, `Hello ${clinicName}, I have a question.`);
  return [
    phone && { kind: 'phone', label: `Call +${phone}`, href: `tel:+${phone}` },
    whatsapp && { kind: 'whatsapp', label: 'Message on WhatsApp', href: whatsapp },
  ].filter(Boolean);
}

export const whatsappLink = (number, message) => {
  const digits = dialable(number);
  return digits ? `https://wa.me/${digits}?text=${encodeURIComponent(message)}` : '';
};
