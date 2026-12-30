// The five signs at Kalpaguru Temple. The app has no texts; these are new. What they say
// is taken from an article on the temple by C. R. Gowri Shanker in the Deccan Chronicle,
// which quotes the engineer of the state's heritage department, and from the page on it
// at telangana360.com; Telangana Tourism has the same three shrines. What there is to see
// is described from the scan. Accounts differ on who built the temple and when, so the
// signs name nobody.
//
// `view` is where a visitor stands to read a sign, and which way they then look (yaw 0
// is towards -z, pi towards +z); `sign` is where it stands. Metres, as in lib/kalpaguru:
// the porch looks towards +z, which is east, and +x is north.
export const PLACES = [
  {
    key: 'temple',
    title: 'Kalpaguru Temple',
    about: 'the temple',
    text: [
      'This is the Kasi Vishweshwara temple at Kalabgur, also written Kalpagur, by the river Manjeera near Sangareddy. Most accounts date it to the 11th to 13th century, under the Kakatiya kings.',
      'The temple and its court were made from photographs of the real place. The land, the trees and the sky were drawn for this visit.',
    ],
    view: { x: -10.9, z: 5.9, yaw: -0.8, pitch: 0.12 },
    sign: { x: -9.2, z: 5.29 },
  },
  {
    key: 'porch',
    title: 'The porch',
    about: 'the porch',
    text: [
      'The porch opens to the east and leads into a hall, with the shrines beyond. Local people say that the first rays of the sun fall at the feet of Vishnu, in the shrine opposite the door.',
      'The door stays closed here: only the outside of the temple was photographed. The red grilles were redrawn from those pictures.',
    ],
    view: { x: 2.4, z: 1.2, yaw: 0.39, pitch: 0.2 },
    sign: { x: 2.47, z: -0.61 },
  },
  {
    key: 'nandi',
    title: 'The Nandi',
    about: 'the Nandi',
    text: [
      'Nandi, the bull of Shiva, has a pavilion of his own. He lies between its stone benches and looks towards the temple.',
      'Go up the steps and look above him. Both ceilings are made of squares of stone, each smaller than the last and turned across it. The one over the Nandi ends in a star, the other in a round flower.',
    ],
    view: { x: 0.2, z: -1.05, yaw: Math.PI, pitch: 0.12 },
    sign: { x: -0.75, z: 0.55 },
  },
  {
    key: 'platform',
    title: 'The stone platform',
    about: 'the platform',
    text: [
      'Over the years soil had built up round the temple, 7 to 9 feet (2 to 3 metres) deep. The state’s heritage department has cleared it away, and the temple can be seen down to its foot again.',
      'Close to, the stone shows rows of small blocks and a band of carved diamonds. There is a carved step well nearby too, which is not part of this visit.',
    ],
    view: { x: -9.5, z: -21, yaw: -2.2, pitch: 0.02 },
    sign: { x: -8.6, z: -19.4 },
  },
  {
    key: 'shrines',
    title: 'Three shrines',
    about: 'the three shrines',
    text: [
      'Three shrines open off one hall, each under a stepped tower of its own. A temple like this is called a trikuta.',
      'Seen from here, Vishnu, lying on the serpent Ananta, has the shrine in front. Shiva, as Kasi Vishweshwara, is in the one on the right, and Krishna, as Venugopala, in the one on the left.',
    ],
    view: { x: -1.2, z: -36, yaw: Math.PI, pitch: 0.15 },
    sign: { x: -1.95, z: -34.35 },
  },
]
