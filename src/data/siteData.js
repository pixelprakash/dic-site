// Cross-page imports for SEARCH_INDEX, at the bottom of this file — pulling
// in the actual per-item data (people, projects, blog posts, ...) rather
// than just the top-level nav menu, so search can jump straight to any
// individual page on the site, not only its section.
import { MEMBERS, MEMBER_CATEGORIES } from './peopleData.js';
import { PROJECTS } from './projectsData.js';
import { RESEARCH_PROJECTS } from './researchProjectsData.js';
import { BLOG_POSTS } from './blogsData.js';
import { CONFERENCES } from './conferencesData.js';
import { CENTRES, EVENTS as NODAL_EVENTS } from './nodalData.js';
import { EXPERIENCES } from './experiencesData.js';

const MEMBER_CATEGORY_LABELS = Object.fromEntries(MEMBER_CATEGORIES.map((c) => [c.id, c.label]));

// `channel` is hardcoded (verified against YouTube's own oEmbed response)
// rather than left for YouTubeEmbed to fetch live — without it, every one
// of these six videos fired an unauthenticated request to youtube.com's
// oEmbed endpoint on every page load just to learn a channel name that
// never changes, undermining the click-gated privacy design already in
// place for the iframe itself (a visitor's IP reached Google on page
// load, before they'd ever chosen to play anything).
// Each film is shown on the page it belongs to (components/PageFilms.jsx);
// `page` is that page's path.
export const VIDEOS = [
  { id: "_jiQ5xb13pE", title: "Ramappa Project", channel: "DIC - IITH", page: "/projects/telangana-cultural-heritage" },
  { id: "OxqstyCRBwU", title: "SHRI Meet Virtual Museum", channel: "DIC - IITH", page: "/research/virtual-museum-gond-artefacts-3d-printing" },
  { id: "hinNkP3qjLo", title: "Drone Taxi", channel: "DIC - IITH", page: "/projects/urban-air-mobility-safety-vr-study" },
  { id: "gVAsxlgAvqw", title: "Dhokra Casting", channel: "DIC - IITH", page: "/research/virtual-museum-gond-artefacts-3d-printing" },
  { id: "2pRFgecS3js", title: "World of PAVs", channel: "DIC - IITH", page: "/research/autonomous-urban-air-mobility-visual-safety" },
  { id: "K0GEoz2SyeE", title: "Fourth All India DIC Meet", channel: "DIC - IITH", page: "/conferences/fourth-all-india-dic-meet" },
];

export const STATS = [
  { number: "6,212", label: "Students Enrolled" },
  { number: "921", label: "Innovations" },
  { number: "228", label: "Workshops Held" },
  { number: "9", label: "Patents Filed" },
];

export const DOMAINS = [
  {
    title: "Cultural Heritage",
    desc: "Gond tribe studies, Dhokra craft, digital preservation of monuments",
    image: "/images/projects/temple-heritage.webp",
  },
  {
    title: "Air Mobility",
    desc: "eVTOL design, autonomous passenger drones, VR perception studies",
    image: "/images/image85.webp",
  },
  {
    title: "VR/AR Education",
    desc: "STEM learning, interactive chemistry lab, educational game design",
    image: "/images/image39.webp",
  },
  {
    title: "Product Design",
    desc: "Solar cookers, bio-bricks, Ekant pods, vegetable dryers",
    image: "/images/projects/aquaproject/aquaponics-1.webp",
  },
];

export const RESEARCH_AREAS = [
  {
    title: "Digital Preservation of Indian Heritage",
    desc: "Study on digital preservation and virtual recreation of UNESCO and tentative heritage sites through photogrammetry, interactive mediums, and haptic VR experience. Includes Ramappa Temple, Thousand Pillar Temple, and Warangal Fort.",
    tags: ["Photogrammetry", "VR", "UNESCO", "ASI"],
    image: "/images/image52.webp",
  },
  {
    title: "Gond Tribal Heritage of Telangana",
    desc: "Comprehensive documentation of tangible and intangible cultural heritage of the Gond tribe. Design intervention workshops for safeguarding Dhokra crafts of Ojha community at Adilabad. Virtual museum and digital repository creation.",
    tags: ["Documentation", "Craft Revival", "Virtual Museum", "Design Intervention"],
    image: "/images/image55.webp",
  },
  {
    title: "Autonomous Urban Air Mobility",
    desc: "Design and development of autonomous passenger drones as air taxis. Full-scale eVTOL prototype, interior design and user experience study. VR-based perception and safety validation with 103 participants.",
    tags: ["eVTOL", "Drone Design", "UX Study", "DST Funded"],
    image: "/images/image84.webp",
  },
  {
    title: "VR/AR in Learning Models",
    desc: "Integrating AI, AR and VR in learning models and measuring their impact. Virtual chemistry lab environments, VR-aided STEM content for schools, and interactive educational game design including Tatva Bhoomi.",
    tags: ["STEM", "Game Design", "VR Lab", "School Education"],
    image: "/images/image40.webp",
  },
  {
    title: "Sustainable Product Innovation",
    desc: "Bio-bricks from agro-waste for sustainable housing. Solar-powered cookers for rural India. Ekant soundproof office pods. Solar vegetable dryer for small-scale vendors. Hydroponics and solar panels for parking areas.",
    tags: ["Sustainability", "Solar", "Bio-materials", "Rural India"],
    image: "/images/image96.webp",
  },
];

/* ─── DIC courses — from the Fifth All India DIC Meet 2025 (IIT Delhi)
   "Academic" exhibition poster, transcribed verbatim. Replaces the earlier
   semester-grouped placeholder list with the real course catalogue. ─── */
export const DIC_COURSES = [
  "Elements & Principles of Design",
  "Evolution of Design",
  "Design Culture and Society",
  "Film Appreciation",
  "Fabrication and Prototyping",
  "English Communication",
  "Life Sciences for Designers",
  "Basic Product Design",
  "Basic Animation and Storyboarding",
  "UI/UX and Creative Coding",
  "Basic Graphic Design and Typography",
  "Digital Fabrication and Prototyping",
  "Introduction to Ergonomics",
  "Programming for Designers",
  "Design for Sustainability and Universal Design",
  "Data and Information Visualization",
  "Design Creativity and Innovation",
  "Product Semantics & Lifecycle Analysis",
  "Design for Mixed Reality and Virtual Environments",
  "Digital Preservation and 3D Documentation",
  "Automobile Design Explorations",
  "Product Design",
  "Mixed Reality and Interventions",
];

// "Impact and Achievements" — same poster.
export const DIC_IMPACT_STATS = [
  { number: "4,688", label: "Students Enrolled in DIC Courses" },
  { number: "9", label: "Design Patents Filed" },
  { number: "889", label: "Innovative Products Delivered / Improved / Initiated" },
  { number: "214", label: "Workshops Held" },
  { number: "25", label: "Start-ups Funded / Initiated / Supported" },
  { number: "192", label: "Technology Transfers" },
];

/* ─── DIC Lab & Facilities — from the same exhibition's "Facilities"
   poster, transcribed verbatim. ─── */
export const DIC_LAB_FACILITIES = [
  {
    name: "VR Cave",
    desc: "An immersive visualization environment for interactive virtual and mixed-reality experiences.",
  },
  {
    name: "1:1 Prototyping Lab",
    desc: "A full-scale product prototyping space enabling real-world testing and design validation.",
  },
  {
    name: "Large-Format Print Lab",
    desc: "High-precision printers supporting industrial-grade visual communication and exhibition design.",
  },
  {
    name: "Mixed Reality Research Lab",
    desc: "A collaborative setup integrating augmented, virtual, and extended reality for research and application in design and learning.",
  },
  {
    name: "Digital Preservation Lab",
    desc: "A dedicated unit for cultural heritage digitization, 3D scanning, and photogrammetry, instrumental in preserving India’s tangible and intangible heritage.",
  },
];

// "Patents of DIC" — from the Fifth All India DIC Meet 2025 (IIT Delhi)
// "Innovation" exhibition poster, transcribed verbatim.
export const PATENTS = [
  { name: "UVC Air Purifier", inventor: "Priyabrata Rautray", id: "375166-001" },
  { name: "Herbal Decoction Maker", inventor: "Upasana Bhandari", id: "385595-001" },
  {
    name: "Electric Truck Carrier",
    desc: "A concept of eco-friendly transportation for heavy and commercial vehicles.",
    inventor: "Vivekananda Chary",
  },
  { name: "Gatti Maker", inventor: "Vivekananda Chary" },
  { name: "Models for NCERT Books", desc: "Using color coding.", inventor: "Upasana Bhandari" },
  { name: "Urban Air Mobility Aircraft", inventor: "Ketan Chaturmutha", type: "Design Patent" },
  { name: "Autonomous Urban Air Mobility Aircraft", inventor: "Ketan Chaturmutha", type: "Design Patent" },
  { name: "Autonomous Advanced Air Mobility", inventor: "Ketan Chaturmutha", type: "Design Patent" },
  { name: "Autonomous Urban Air Mobility for Intra-city Travel of Passengers", inventor: "Ketan Chaturmutha", type: "Design Patent" },
];

// "DIC IITH Projects" — the running list of additional works from the same
// Innovation poster. Titles only (no descriptions were given on the
// poster), transcribed verbatim aside from obvious typo fixes ("Wast" →
// "Waste", "Airiport" → "Airport") and joining one item split across two
// bullet lines on the poster ("Design and Development of" / "Autonomous
// Passenger Drone").
export const DIC_SELECTED_WORKS = [
  "Hayat Baskshi 360 Degree Animation",
  "Digitization Indian Heritage Monuments In Virtual & Augmented Reality",
  "Design Education",
  "Perumthachan’s Pond a VR Experience",
  "VR of Qutub Shahi Tombs at RGIA Airport",
  "Bio-Brick Development of Sustainable & Cost Effective Building Material",
  "Chairish",
  "3D Digital Interaction-Experience Design",
  "Sugarchitecture",
  "Projection Mapping",
  "Data Visualization",
  "Photography",
  "Word and Image",
  "Ek Cup Chaha - An Animated Short Film",
  "Eidolon - Mirrored Souls",
  "IIT Hyderabad App Prototype - UX Methodology",
  "Animation",
  "Digital/Concept Art",
  "Ek Raat - An Animated Short Film",
  "Where Are You From? - A Photo Series on Diaspora",
  "Moving Images: Shuchi - Animated Short Film",
  "Charminar Map Design",
  "A Photo Series on Indian Women",
  "Sensory Map",
  "Recreating the Vendor’s Cart",
  "Lighting Solutions for Market in Charminar",
  "Barrier Free Urinal",
  "Rotating Frame",
  "Dust Bin for Dry or Plastic Waste",
  "Public Toilet",
  "Waste Management through Smart Bins (Final Project)",
  "Deployable Barricade for Traffic Police",
  "Urban Space Design: Charminar",
  "Dry Waste Dustbin for Shopkeepers",
  "Adding Harmonious Elements around Charminar",
  "Design and Development of Autonomous Passenger Drone",
  "Enabling Smart Cities",
  "Enabling ‘Start-Up India’",
  "Project - Eye See",
  "User Experience of National Park - Sanjay Gandhi National Park",
  "Paan Spitoon",
];

export const PARTNERS = [
  "MeitY", "SHRI", "Suzuki", "TalentSprint", "Wacom India",
  "Govt. of Rajasthan", "WWF", "ASI Hyderabad", "DST", "DSIR",
  "Ministry of Culture", "IIT Hyderabad", "ICMR",
];

export const ABOUT_STACK_IMAGES = [
  { src: "/images/projects/aquaproject/aquaponics-1.webp", alt: "Urban aquaponics prototype at DIC", rotation: -12 },
  { src: "/images/projects/temple-heritage.webp", alt: "Cultural heritage documentation", rotation: 6 },
  { src: "/images/image85.webp", alt: "Autonomous air mobility prototype", rotation: -5 },
  { src: "/images/image39.webp", alt: "VR and AR education research", rotation: 10 },
];

export const MARQUEE_IMAGES = [
  "/images/image103.webp",
  "/images/image67.webp",
  "/images/image7.webp",
  "/images/image52.webp",
  "/images/image84.webp",
  "/images/image55.webp",
  "/images/image85.webp",
  "/images/image39.webp",
  "/images/image56.webp",
  "/images/image68.webp",
];

export const NAV_LINKS = [
  {
    label: "About",
    path: "/about",
  },
  {
    label: "Research",
    path: "/research",
    // Mega-menu parked — was still the unfinished Lorem Ipsum placeholder
    // scaffold, never filled in with real Research sub-sections. Kept
    // here rather than deleted so it's ready to fill in and re-enable
    // later (see NavLinkItem/Navbar.jsx for where `link.menu` is read).
    // menu: {
    //   columns: [
    //     {
    //       heading: "Lorem Ipsum",
    //       items: [
    //         { label: "Excepteur sint occaecat", desc: "Cupidatat non proident sunt in culpa.", path: "/research" },
    //         { label: "Qui officia deserunt", desc: "Mollit anim id est laborum lorem.", path: "/research" },
    //         { label: "Ipsum dolor sit amet", desc: "Consectetur adipiscing elit sed do.", path: "/research" },
    //       ],
    //     },
    //     {
    //       heading: "Dolor Sit Amet",
    //       items: [
    //         { label: "Eiusmod tempor incididunt", desc: "Ut labore et dolore magna aliqua.", path: "/research" },
    //         { label: "Ut enim ad minim veniam", desc: "Quis nostrud exercitation ullamco.", path: "/research" },
    //         { label: "Laboris nisi ut aliquip", desc: "Ex ea commodo consequat duis aute.", path: "/research" },
    //       ],
    //     },
    //   ],
    //   featured: {
    //     image: "/images/image85.webp",
    //     label: "Lorem Ipsum Dolor",
    //     desc: "Ut enim ad minim veniam quis nostrud exercitation ullamco laboris.",
    //     path: "/research",
    //     cta: "Learn more",
    //   },
    // },
  },
  {
    label: "Projects",
    path: "/projects",
  },
  {
    label: "People",
    path: "/people",
  },
  {
    label: "Education",
    path: "/education",
    // Mega-menu parked — same unfinished Lorem Ipsum placeholder as
    // Research's, above. Kept, not deleted; fill in and uncomment when
    // there's real content for it.
    // menu: {
    //   columns: [
    //     {
    //       heading: "Lorem Ipsum",
    //       items: [
    //         { label: "Nemo enim ipsam", desc: "Voluptatem quia voluptas sit aspernatur.", path: "/education" },
    //         { label: "Aut odit aut fugit", desc: "Sed quia consequuntur magni dolores.", path: "/education" },
    //         { label: "Eos qui ratione", desc: "Voluptatem sequi nesciunt neque porro.", path: "/education" },
    //       ],
    //     },
    //     {
    //       heading: "Dolor Sit Amet",
    //       items: [
    //         { label: "Quisquam est qui dolorem", desc: "Ipsum quia dolor sit amet consectetur.", path: "/education" },
    //         { label: "Adipisci velit sed quia", desc: "Non numquam eius modi tempora.", path: "/education" },
    //         { label: "Incidunt ut labore", desc: "Et dolore magnam aliquam quaerat.", path: "/education" },
    //       ],
    //     },
    //   ],
    //   featured: {
    //     image: "/images/image56.webp",
    //     label: "Lorem Ipsum Dolor",
    //     desc: "At vero eos et accusamus et iusto odio dignissimos ducimus.",
    //     path: "/education",
    //     cta: "Learn more",
    //   },
    // },
  },
  {
    label: "Practices",
    path: "/practices",
  },
  {
    label: "DIC Nodal",
    path: "/nodal",
  },
  // "All India DIC Meet 26" nav item — parked for now (route + page are parked
  // too, see App.jsx). Un-comment to bring it back.
  // {
  //   label: "All India DIC Meet 26",
  //   path: "/all-india-dic-meet-26",
  // },
  {
    label: "Updates",
    path: "/news",
    menu: {
      columns: [
        {
          items: [
            { label: "News & Updates", desc: "Announcements, openings, talks and recent work.", path: "/news" },
            { label: "DIC Hosted Conferences", desc: "National and international conferences organised by DIC.", path: "/conferences" },
            { label: "Blogs & Articles", desc: "Research notes and articles from the DIC community.", path: "/blogs" },
            // Events and Workshops have no content yet. Their pages and routes
            // are kept; un-comment these once there is something to show.
            // { label: "Events", desc: "Talks, exhibitions, and gatherings from across the Centre.", path: "/events" },
            // { label: "Workshops", desc: "Hands-on sessions in design, fabrication, and emerging tech.", path: "/workshops" },
          ],
        },
      ],
    },
  },
];

export const CONTACT_LINK = { label: "Contact", path: "/contact" };

// Placeholder copy — swap each title/excerpt for a real announcement
// before launch. Kept as plain Lorem Ipsum rather than invented "sample"
// news so nothing here reads as a real, factual claim in the meantime.
export const NEWS = [
  {
    id: "n1",
    title: "Lorem ipsum dolor sit amet consectetur",
    excerpt: "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.",
    date: "2026-06-24",
    image: "/images/image52.webp",
    tag: "Placeholder",
  },
  {
    id: "n2",
    title: "Ut enim ad minim veniam quis nostrud",
    excerpt: "Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.",
    date: "2026-06-18",
    image: "/images/image85.webp",
    tag: "Placeholder",
  },
  {
    id: "n3",
    title: "Duis aute irure dolor in reprehenderit",
    excerpt: "Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur.",
    date: "2026-06-02",
    image: "/images/image84.webp",
    tag: "Placeholder",
  },
  {
    id: "n4",
    title: "Excepteur sint occaecat cupidatat non proident",
    excerpt: "Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.",
    date: "2026-03-07",
    image: "/images/image40.webp",
    tag: "Placeholder",
  },
];

export function getNewsById(id) {
  return NEWS.find((n) => n.id === id);
}

export const COLLABORATORS = [
  { name: "MeitY", logo: "/images/collablogos/1.meity.webp" },
  { name: "SHRI", logo: null },
  { name: "Suzuki", logo: "/images/collablogos/3.suzuki.webp" },
  { name: "TalentSprint", logo: "/images/collablogos/4.talentsprint.webp" },
  { name: "Wacom India", logo: "/images/collablogos/5.wacom.webp" },
  { name: "Govt. of Rajasthan", logo: "/images/collablogos/6.govtofrajastan.webp" },
  { name: "WWF", logo: "/images/collablogos/7.wwf.webp" },
  { name: "ASI Hyderabad", logo: "/images/collablogos/8.asihyd.webp" },
  { name: "DST", logo: "/images/collablogos/9.dst.webp" },
  { name: "DSIR", logo: "/images/collablogos/10.dsir.webp" },
  { name: "Ministry of Culture", logo: "/images/collablogos/11.ministryofculture.webp" },
  { name: "ICMR", logo: "/images/collablogos/12.icmr.webp" },
].map((c, i) => ({ id: `c${i + 1}`, ...c }));

export const REQUEST_TYPES = [
  "General enquiry",
  "Research collaboration",
  "Media & press",
  "Internships & fellowships",
];

export const GALLERY_IMAGES = [
  { src: "/images/image103.webp", alt: "DIC field visit and site documentation" },
  { src: "/images/image67.webp", alt: "Cultural heritage documentation in the field" },
  { src: "/images/projects/aquaproject/aquaponics-2.webp", alt: "Students building the urban aquaponics prototype" },
  { src: "/images/image52.webp", alt: "Ramappa Temple digital preservation study" },
  { src: "/images/image84.webp", alt: "Autonomous air mobility prototype trial" },
  { src: "/images/image55.webp", alt: "Dhokra craft revival workshop" },
  { src: "/images/image85.webp", alt: "eVTOL interior user experience study" },
  { src: "/images/image39.webp", alt: "VR and AR education research session" },
  { src: "/images/image56.webp", alt: "Student design review at DIC" },
  { src: "/images/image68.webp", alt: "DIC studio and workshop space" },
  { src: "/images/image40.webp", alt: "Virtual chemistry lab interface" },
  { src: "/images/projects/aquaproject/aquaponics-6.webp", alt: "Fish and duckweed in the aquaponics pond" },
];

// The previous three entries here (Ananya Sharma, Rohan Vats, Meher Iyer)
// were placeholder/composite quotes, not real testimonials — removed
// rather than restored alongside a genuine one.
export const TESTIMONIALS = [
  {
    id: "chandrakanth-mdes-2027",
    quote: "My six months at DIC have been a really special experience. As a Product Design student, I've had the chance to explore diverse projects—from cultural heritage and digital preservation to AI and experimental design. What I enjoy most is the people; everyone is welcoming, supportive, and it genuinely feels like a little family. Working on projects like the solar dehydrator and experimenting with AI filmmaking has given me the freedom to explore, learn, and try new things. DIC has truly been a great space to learn and grow.",
    name: "Chandrakanth",
    role: "M.Des Student, IIT Hyderabad (Class of 2027)",
    avatar: "/images/testimonials/chandu.webp",
  },
];

export const FAQS = [
  {
    q: "What does the Design Innovation Centre actually do?",
    a: "DIC is IIT Hyderabad's Nodal Centre for design-led innovation. We run interdisciplinary research across cultural heritage, autonomous mobility, immersive education, and sustainable product design, and translate that research into working prototypes.",
  },
  {
    q: "How can my organisation collaborate with DIC?",
    a: "We partner with government bodies, NGOs, and industry on sponsored research, joint prototyping, and technology transfer. Reach out through the Contact page and our team will connect you with the right research group.",
  },
  {
    q: "Does DIC offer internships or student fellowships?",
    a: "Yes — DIC hosts student fellows and interns across all four research domains throughout the year. Openings are announced on the Updates page as projects are funded.",
  },
  {
    q: "Which research domains does DIC focus on?",
    a: "Our current focus areas are Cultural Heritage, Air Mobility, VR/AR Education, and Product Design — spanning digital preservation, eVTOL prototyping, immersive learning tools, and sustainable product innovation.",
  },
  {
    q: "Is DIC's work published or open for academic citation?",
    a: "Many of our projects result in publications, patents, and open datasets. Get in touch with the relevant research group for citation details or access to published findings.",
  },
  {
    q: "Where is the DIC campus located?",
    a: "DIC is based at the IIT Hyderabad campus in Kandi, Sangareddy district, Telangana. Visit details and directions are available on our Contact page.",
  },
];

/* ─── Search index — aggregated for the navbar search ─── */
/* `live` carries the CMS's current content (see lib/cms.js); anything left out
   falls back to the built-in data, so SEARCH_INDEX below still works with no
   network. Placeholder stand-in members, hidden research projects and the
   lorem-ipsum NEWS cards are never indexed. */
export function buildSearchIndex(live = {}) {
  const {
    members = MEMBERS,
    projects = PROJECTS,
    researchProjects = RESEARCH_PROJECTS,
    blogs = BLOG_POSTS,
    conferences = CONFERENCES,
    centres = CENTRES,
    events = NODAL_EVENTS,
    feed = [],
  } = live;

  return [
  ...NAV_LINKS.flatMap((link) => [
    { id: `nav-${link.path}`, title: link.label, desc: "Section", path: link.path, category: "Menu" },
    ...(link.menu
      ? link.menu.columns.flatMap((col) =>
          col.items.map((item) => ({
            id: `nav-${link.path}-${item.label}`,
            title: item.label,
            desc: item.desc,
            path: item.path,
            category: link.label,
          })),
        )
      : []),
  ]),
  ...DOMAINS.map((d) => ({
    id: `domain-${d.title}`,
    title: d.title,
    desc: d.desc,
    path: "/",
    hash: "#research-domains",
    category: "Research Domain",
  })),
  ...RESEARCH_AREAS.map((r) => ({
    id: `research-${r.title}`,
    title: r.title,
    desc: r.desc,
    path: "/research",
    category: "Research",
  })),
  ...feed.map((n) => ({
    id: `news-${n.id}`,
    title: n.title || n.text.split("\n")[0],
    desc: n.text,
    path: `/news/${n.slug}`,
    category: "News",
  })),
  ...FAQS.map((f, i) => ({
    id: `faq-${i}`,
    title: f.q,
    desc: f.a,
    path: "/",
    hash: "#faq",
    category: "FAQ",
  })),
  { id: "page-contact", title: "Contact DIC", desc: "Get in touch with the team", path: "/contact", category: "Menu" },
  { id: "page-experiences", title: "All experiences", desc: "Every 3D place made by DIC, to walk around in a browser or a headset", path: "/experiences", category: "Experience" },
  { id: "page-courses", title: "Courses and admission enquiries", desc: "To apply or enrol in a DIC course, ask the Centre about eligibility and dates", path: "/education", hash: "#enquire", category: "Education" },

  // Placeholder stand-in cards (no confirmed person yet) are excluded —
  // they have no real /people/:slug page to link to.
  ...Object.entries(members).flatMap(([categoryId, list]) =>
    list
      .filter((m) => !m.placeholder)
      .map((m) => ({
        id: `person-${m.id}`,
        title: m.name,
        desc: m.bio || m.role,
        path: `/people/${m.id}`,
        category: MEMBER_CATEGORY_LABELS[categoryId] || "People",
      })),
  ),

  ...projects.map((p) => ({
    id: `project-${p.slug}`,
    title: p.title,
    desc: p.tagline,
    path: `/projects/${p.slug}`,
    category: "Project",
  })),

  ...EXPERIENCES.map((e) => ({
    id: `experience-${e.id}`,
    title: e.title,
    desc: e.text,
    path: "/experiences",
    hash: `#${e.id}`,
    category: "Experience",
  })),

  ...researchProjects.filter((r) => !r.hidden).map((r) => ({
    id: `research-project-${r.slug}`,
    title: r.title,
    desc: r.tagline,
    path: `/research/${r.slug}`,
    category: "Research Project",
  })),

  ...blogs.map((b) => ({
    id: `blog-${b.id}`,
    title: b.title,
    desc: b.excerpt,
    path: b.path,
    category: "Blog",
  })),

  ...conferences.map((c) => ({
    id: `conference-${c.id}`,
    title: c.title,
    desc: c.tagline,
    path: c.path,
    category: "Conference",
  })),

  ...centres.map((c) => ({
    id: `centre-${c.code}`,
    title: c.name,
    desc: c.note,
    path: "/nodal",
    hash: "#network",
    category: "Nodal Network",
  })),

  ...events.map((e, i) => ({
    id: `nodal-event-${i}`,
    title: e.title,
    desc: e.desc,
    path: "/nodal",
    hash: "#events",
    category: "Nodal Event",
  })),
  ];
}

export const SEARCH_INDEX = buildSearchIndex();
