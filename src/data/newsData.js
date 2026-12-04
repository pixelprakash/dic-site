// News items kept in the code, shown together with the ones published in the CMS
// (News & Updates). Use this for items added by a developer; everyday posts
// belong in the CMS. An item with the same `url` or `slug` in the CMS replaces
// the one here, so it never appears twice.
const PHOTO = '/images/news/solar-aquaponics'; // supplied by the Centre

export const NEWS_POSTS = [
  {
    id: 'code-ani-solar-aquaponics',
    slug: 'iit-hyderabad-students-sunlight-fish-waste',
    title: 'IIT Hyderabad students turn sunlight and fish waste into sustainable solutions',
    // Our own summary of ANI's report (10 November 2026), not its wording.
    text: 'News agency ANI reports on two low-cost projects by IIT Hyderabad students.\n\nThe first is a portable, waterproof solar cooker meant for daily-wage workers. Reflective sheets focus sunlight on an aluminium tiffin box, so food such as rice can be cooked without gas, electricity or firewood.\n\nThe second is an aquaponics system that combines fish farming with growing plants without soil. Water from the fish tank carries waste to the plant beds, where bacteria turn it into nutrients; the plants take them up and the cleaned water returns to the fish.',
    date: '2026-11-10T16:03:00+05:30',
    url: 'https://www.aninews.in/news/national/general-news/iit-hyderabad-students-turn-sunlight-and-fish-waste-into-sustainable-solutions20261110155819/',
    topic: 'In the news',
    pinned: false,
    closesOn: '',
    cta: null,
    images: [
      {
        src: `${PHOTO}.webp`,
        srcSet: `${PHOTO}-600.webp 600w, ${PHOTO}-1000.webp 1000w, ${PHOTO}.webp 1600w`,
        thumb: `${PHOTO}-1000.webp`,
        alt: 'Two students tend seedlings and aloe vera in planters of the soilless farming system',
        // where to centre it when a card crops it to a taller shape
        focus: '72% center',
      },
    ],
  },
];
