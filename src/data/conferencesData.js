// Pulled out of Conferences.jsx so the site search index (siteData.js) can
// list individual conferences without a data file reaching into a page
// component.
export const CONFERENCES = [
  {
    id: 'fourth-all-india-dic-meet',
    title: 'Fourth All India Design Innovation Centre Meet',
    tagline: 'Hosted by IIT Hyderabad, 2–3 May 2024 — showcasing work from DIC centres across the country.',
    internal: true,
    path: '/conferences/fourth-all-india-dic-meet',
  },
  {
    id: '6th-mobile-studies-congress',
    title: '6th Mobile Studies Congress',
    tagline: 'Held at IIT Hyderabad, 21–23 August 2026, on the theme “Go Mobile, Stay Connected”.',
    internal: false,
    path: 'https://www.6thmobilestudiescongress.org',
  },
];

// Fuller details shown on the conferences page, keyed by id. They take
// precedence over the CMS entry of the same conference, which only has a short
// line. Facts are from the conference's own website.
export const CONFERENCE_DETAILS = {
  '6th-mobile-studies-congress': {
    tagline: 'Held at IIT Hyderabad, 21–23 August 2026, on the theme “Go Mobile, Stay Connected”.',
    description: [
      'The 6th Mobile Studies Congress, hosted by the Department of Design at IIT Hyderabad, brought together researchers, filmmakers, designers and industry professionals to examine how mobile media, cellphilming and smart technologies are changing everyday life, society and the creative industries.',
      'Its three days of talks, workshops and screenings included the smartphone film festival of the Mobile Innovation Networks and Association (MINA). Prof. Deepak John Mathew, Principal Investigator of DIC, was a conference chair and convener.',
    ],
  },
};
