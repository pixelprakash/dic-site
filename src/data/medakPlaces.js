// The five signs at Medak Cathedral. The app has no texts; these are new, and say only
// what the district's own page on the cathedral (medak.telangana.gov.in) and articles
// in The Hindu (25 December 2023) and the Deccan Herald (22 December 2011) agree on.
//
// `view` is where a visitor stands to read a sign, and which way they then look (yaw 0
// is towards -z, pi towards +z); `sign` is where it stands. Metres, as in lib/medak.
export const PLACES = [
  {
    key: 'cathedral',
    title: 'Medak Cathedral',
    about: 'the cathedral',
    text: [
      'Often called Medak Church, this is the cathedral of the Church of South India’s Diocese of Medak. The Reverend Charles Walker Posnett, a British Wesleyan Methodist, had it built. It was consecrated on 25 December 1924.',
      'The church you see here was made from photographs of the real one. The garden was drawn for this visit.',
    ],
    view: { x: -2.3, z: -35.6, yaw: Math.PI, pitch: 0.16 },
    sign: { x: -3.05, z: -33.95 },
  },
  {
    key: 'tower',
    title: 'The bell tower',
    about: 'the bell tower',
    text: ['The tower is 175 feet (53 metres) high, with a pinnacle at each of its four corners. It can be seen from far away.'],
    view: { x: 3.2, z: -17.5, yaw: Math.PI - 0.075, pitch: 0.42 },
    sign: { x: 2.33, z: -15.9 },
  },
  {
    key: 'porch',
    title: 'The main porch',
    about: 'the main porch',
    text: [
      'Work on the church began in 1914 and took ten years. As the story goes, Posnett started it during a famine, so that poor people would have work.',
      'The doors stay closed here: this visit is to the outside of the church.',
    ],
    view: { x: 4.6, z: 8.6, yaw: Math.PI - 0.33, pitch: 0.24 },
    sign: { x: 3.36, z: 9.92 },
  },
  {
    key: 'glass',
    title: 'The stained glass',
    about: 'the stained glass',
    text: [
      'Three great windows, designed by the English artist Frank O. Salisbury, show the birth of Christ, the Crucifixion and the Ascension.',
      'From outside the glass looks dark. Its pictures are seen from within, with daylight behind them.',
    ],
    view: { x: -23, z: 50.5, yaw: -2.755, pitch: 0.34 },
    sign: { x: -22.99, z: 52.38 },
  },
  {
    key: 'altar',
    title: 'Behind the altar',
    about: 'the window behind the altar',
    text: ['The window in the middle is behind the altar. Its glass shows the Ascension of Christ. Installed in 1927, it was the first of the three great windows.'],
    view: { x: 1.2, z: 104.95, yaw: 0.05, pitch: 0.27 },
    sign: { x: 1.87, z: 103.5 },
  },
]
