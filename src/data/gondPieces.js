// The pieces in the Gond Virtual Museum: what their cards say, the voice that tells it,
// and where they stand.
//
// STORIES are the app's own labels, word for word but for small slips of the pen, and
// `voice` is its recording of each. The app shows nine pieces. The other eleven come from
// the museum's own 3D files, which hold a name for each and nothing more, so those cards
// only say what can be seen; where a piece shows an animal that has a story, it is told
// there too.
//
// `at` is x, z in metres. `from` is the side a visitor looks from, in degrees from +z
// towards +x, and `far` how many metres away they stand.
const STORIES = {
  waghoba:
    'The six clans’ phratries worship Waghoba as their “Persa Pen”, the supreme clan god. The totem used to be offered to the Persa Pen in annual clan festivals whenever the wish of the devotees was fulfilled. The artefact needs to be pre-ordered to receive it on time during the festival. The intricate designs and patterns created on the Waghoba are derived from the traditional mark-making and wax coil methods used in Dhokra. The hole which is visible in the centre of the totem is usually used to hold offerings and lamps at the time of worship.',
  kachoba:
    'The Gonds of the four clan phratries of Telangana worship Kachoba, their sacred totem, as their “Persa Pen”, the supreme clan god. Apart from the socio-cultural significance, Ojha artisans of Telangana draw their inspiration from the sacred totem of Kachoba to create decorative craft pieces and utilitarian objects such as paperweights, pen holders and lamps. The intricate designs and patterns created on the Kachoba are derived from traditional mark-making. Sacred symbols signify celestial bodies such as the sun, moon, earth, sky, fire, water and air through five dots and signs of a circle and a crescent.',
  dhupdan:
    'Dhupli (lamp) is made to be a ritualistic as well as a utilitarian artefact to be used in the household. It has a sacred place in the time of Persa Pen pooja. Each clan phratry customises designs by adding the symbolism as per their clan totem. The intricate designs and patterns created on the Dhupli are derived from the traditional mark-making and wax coil methods used in Dhokra. As per the local Gondi belief, the mark of seven sacred elements is essential when it comes to creating sacred objects. Without such symbols, God would not accept their offerings and worship.',
  ghoda:
    'Locally known as Ghoda (horse). It has ritualistic and decorative significance. It is still used as an offering to the village god Bheem Dev and goddess Jangu Bai. At the time of the local festivals, these artefacts need to be ordered in advance to get them on time. The coil method has been used to create the forms in Dhokra. Intricate designs and coil works combined create aesthetically appealing craft pieces in demand in the contemporary export handicraft markets. It derives its inspiration from the clay horses usually created as part of the offerings by the local potters since earlier times.',
  mor:
    'Locally known as Mor (peacock). It is made to be a decorative artefact to be placed in the home locally and to sell in the contemporary marketplace. The Mor is thus one of the favourite forms of decorative artefacts. The decorative artefacts have less ornamentation compared to the sacred and ritualistic artefacts. The Mor is one of the highest-selling decorative pieces in the local as well as export handicraft markets. Nowadays it is also being replicated in mediums such as aluminium to reduce raw material costs.',
  hiran:
    'Locally known as Hiran (deer). It is made to be a decorative artefact to be placed in the home locally and to sell in the marketplace. The Hiran is one of the favourite forms, derived from the local folklore popular in the Gondi culture. Traditionally it used to be made from brass metal; nowadays it is also being replicated in mediums such as aluminium to reduce the raw material cost and to make it more affordable to compete in contemporary craft markets. The decorative artefacts have less ornamentation compared to the sacred and ritualistic artefacts.',
  hathi:
    'Locally known as Hathi (elephant). It is made to be a decorative artefact to be placed in the home as well as to sell in the contemporary marketplace. As per the Ojha artisans, it is one of the very recent forms adopted in their craft products. A pair of elephants is one of the highest-selling decorative pieces in the export handicraft markets. It is usually made in various sizes and as per the demands of the customers. The elephant made its way into the Ojha crafts inspired by the clay toy elephants traditionally made by the village potters.',
  machali:
    'Locally known as Machali (fish). It is made to be a decorative artefact. As per the Ojha artisans, it is one of the very recent forms adopted in their craft products. A pair of fish is one of the highest-selling decorative pieces in the export handicraft markets. It is usually made in various sizes and as per the demands of the customers. Intricate designs and coil works combined create aesthetically appealing craft pieces in demand in the export handicraft market.',
  tavij:
    'The Tavij is adorned on the waist or hand by the members of the Gond community in the Telangana region. The shape and size differ from the conventional Tavij used more commonly in other regions. The hollow part contains local medicinal herbs and is sealed after stuffing and then attached with black or red thread. Traditionally it was made in sizes of around 1 inch, but nowadays smaller pendant sizes are also available in brass. The beholder usually keeps it near to the body with the belief to gain immunity through the medicinal properties and protection against germs while wandering in the forests in earlier times.',
}

const facts = (size, artisan, village) => [
  ['Material', 'Brass'],
  ['Method', 'Dhokra casting'],
  ...(size ? [['Size', size]] : []),
  ['Artisan', artisan],
  ['Village', village],
  ['Year', '2021'],
]
const size = (length, width, height) => `${length} cm long, ${width} cm wide, ${height} cm high`

/* The nine pieces of the app. */
export const LABELLED = [
  { key: 'waghoba', title: 'Waghoba (tiger)', voice: 'waghoba', facts: facts(size(14.2, 5.2, 10.9), 'Ojha Uika Inderjeet', 'Belsari Rampur'), at: [-1.25, 13.7], from: 172, far: 1 },
  { key: 'kachoba', title: 'Kachoba (tortoise)', voice: 'kachoba', facts: facts(null, 'Ojha Uika Inderjeet', 'Belsari Rampur'), at: [-1.28, 10.67], from: 25, far: 0.88 },
  { key: 'dhupdan', title: 'Dhupdan (lamp)', voice: 'dhupli_lamp', facts: facts(size(12.7, 10, 12), 'Uika Inderjeet, Rukmi Uika', 'Rampur Belsari'), at: [0.15, 5.93], from: 45, far: 1 },
  { key: 'ghoda', title: 'Ghoda (horse)', voice: 'ghoda', facts: facts(size(11.7, 4.5, 12.2), 'Uika Inderjeet, Rukmi Uika', 'Rampur Belsari'), at: [4.05, 3.96], from: -35, far: 1 },
  { key: 'mor', title: 'Mor (peacock)', voice: 'morpakshi', facts: facts(size(9.9, 7, 13.5), 'Rukmibai', 'Chittalbori'), at: [-1.71, 1.95], from: 25, far: 1 },
  { key: 'hiran', title: 'Hiran (deer)', voice: 'hiran', facts: facts(size(7.2, 2.2, 5.1), 'Ramchandra Kova', 'Chittalbori'), at: [-1.73, -1.09], from: 50, far: 1 },
  { key: 'hathi', title: 'Hathi (elephant)', voice: 'hathi', facts: facts(size(10.5, 9.2, 6.6), 'Bhairouv Kova', 'Chittalbori'), at: [1.32, -1.77], from: -40, far: 1 },
  { key: 'machali', title: 'Machali (fish)', voice: 'machali', facts: facts(size(10.4, 1.4, 4.3), 'Uika Inderjeet, Rukmi Uika', 'Rampur Belsari'), at: [0.62, -5.76], from: 0, far: 0.9 },
  { key: 'tavij', title: 'Tavij (amulet)', voice: 'tavij', facts: facts(size(2.7, 2.2, 5.1), 'Ojha Uika Inderjeet', 'Belsari Rampur'), at: [2.83, -8.4], from: 5, far: 0.95 },
].map((piece) => ({ ...piece, text: [STORIES[piece.key]] }))

/* The eleven that the app has not. */
export const MORE = [
  { key: 'nagoba', title: 'Nagoba (cobra)', text: ['Nagoba, the snake deity, rises from its coils with its hood spread. The Mesram clan of the Gonds honours Nagoba every year at the Nagoba Jatra festival, which one of the museum’s films shows.'], at: [1.3, 14.3], from: 222, far: 0.76 },
  { key: 'horse', title: 'Ghoda (second horse)', text: ['This Ghoda stands on long, thin legs.', STORIES.ghoda], voice: 'ghoda', at: [4.2, 6.3], from: -80, far: 0.88 },
  { key: 'peacock', title: 'Mor (second peacock)', text: ['This Mor stands on a round, coiled base, its tail raised behind it.', STORIES.mor], voice: 'morpakshi', at: [1.75, 8.2], from: 140, far: 0.8 },
  { key: 'flower', title: 'Peacock with a flower', text: ['A bird with a crest like a peacock’s. In place of a tail it carries a large open flower.'], at: [-4.1, 2.9], from: 115, far: 1.1 },
  { key: 'dog', title: 'Dog', text: ['A dog with pricked ears and a ringed collar, its tail curled up over its back.'], at: [4, 1.5], from: -50, far: 0.86 },
  { key: 'deer', title: 'Hiran (second deer)', text: ['This Hiran has no antlers.', STORIES.hiran], voice: 'hiran', at: [-3.9, -1.5], from: 50, far: 0.86 },
  { key: 'fish', title: 'Machali (second fish)', text: ['This Machali has a broad body and a wide tail.', STORIES.machali], voice: 'machali', at: [4.5, -10.7], from: -65, far: 0.86 },
  { key: 'bell', title: 'Hand bell', text: ['A hand bell. Its handle ends in the head of a horned animal.'], at: [-1.9, -12.3], from: 40, far: 0.78 },
  { key: 'stag', title: 'Stag’s head', text: ['A stag’s head with branching antlers. Two round bells hang from the ring below it.'], at: [-4.6, -10], from: 75, far: 0.95 },
  { key: 'pipe', title: 'Pipe', text: ['A pipe to blow, with a wide, flared mouth. It rests on two thin posts.'], at: [-3.9, 11.6], from: 118, far: 0.76 },
  { key: 'jar', title: 'Measuring jar', text: ['A round jar for measuring, open at the top.'], at: [4.5, -5.9], from: -60, far: 0.9 },
]

export const PIECES = [...LABELLED, ...MORE]

/* The bells that hang from the beams: the size of what is there to point at, how far away
   a visitor stands, and x and z of each. */
export const BELLS = [
  { title: 'Hanging bell', text: ['A cast bell, hung on a chain from the beam above.'], wide: 0.22, low: 1.88, high: 2.2, far: 1, at: [[-0.98, 14.44], [-2.93, 14.44], [2.2, -14.4], [-1.28, -14.4]] },
  { title: 'Round bell', text: ['A small round bell, hung on a long chain from the beam above.'], wide: 0.12, low: 1.81, high: 1.96, far: 0.7, at: [[2.835, 1.45], [2.835, 3.75], [2.835, 6], [-1.765, 3.75], [-1.765, 0.55], [-1.765, -2.45], [2.835, -5.55], [2.835, -7], [2.835, -11.75]] },
]
