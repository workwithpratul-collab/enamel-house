// Everything a clinic would change lives here.
export const config = {
  clinicName: 'Enamel House',

  // Digits with country code, e.g. '919876543210'. Empty hides every button that needs it.
  whatsappNumber: '',
  phoneNumber: '',

  // Sample opening times. Indian time, 24-hour clock. One entry per weekday, Sunday first. null means closed.
  openingTimes: [
    null,
    { open: '10:00', close: '20:00' },
    { open: '10:00', close: '20:00' },
    { open: '10:00', close: '20:00' },
    { open: '10:00', close: '20:00' },
    { open: '10:00', close: '20:00' },
    { open: '10:00', close: '17:00' },
  ],

  // Sample prices in rupees. Change these before showing the site to patients.
  prices: {
    cleaning: { visits: '1 visit', from: 800, to: 1500 },
    filling: { visits: '1 visit', from: 1000, to: 2500 },
    root: { visits: '2 or 3 visits', from: 4500, to: 9500 },
    crown: { visits: '2 visits', from: 5500, to: 15000 },
    implant: { visits: '4 or 5 visits', from: 28000, to: 55000 },
    align: { visits: 'A visit every 4 to 8 weeks', from: 38000, to: 120000 },
  },

  // India's National Dental Commission issued an advisory on 14 October 2026 that flags
  // publishing patient testimonials and before and after photos. The clinic must decide
  // whether it may use real ones before adding any. false hides the section with no gap.
  showTestimonials: true,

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
