// Everything a clinic would change lives here.
export const config = {
  clinicName: 'Enamel House',

  // Digits with country code, e.g. '919876543210'. Empty shows a setup note instead of a link.
  whatsappNumber: '',
  phoneNumber: '',

  // Indian time, 24-hour clock. One entry per weekday, Sunday first. null means closed.
  openingTimes: [
    null,
    { open: '10:00', close: '20:00' },
    { open: '10:00', close: '20:00' },
    { open: '10:00', close: '20:00' },
    { open: '10:00', close: '20:00' },
    { open: '10:00', close: '20:00' },
    { open: '10:00', close: '17:00' },
  ],

  // Made-up free times. The site turns these into real dates from today onwards,
  // using one row per open day and starting again at the top when it runs out.
  sampleSlots: {
    daysToShow: 6,
    minutesNotice: 60,
    rows: [
      ['11:30', '13:00', '16:30', '18:00', '19:15'],
      ['10:15', '12:00', '15:45', '17:30'],
      ['10:45', '14:30', '16:00', '18:45'],
    ],
  },
};
