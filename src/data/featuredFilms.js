// The films in the Home page slider (components/FilmSlider.jsx): the Centre's
// YouTube uploads and television coverage of its work.
//   start   second the silent preview begins at (to skip title cards)
//   from    second the full film begins at, for videos where only a later part
//           is about the Centre
//   stills  which of YouTube's three in-film frames to show while loading
//           (all three if left out). Name only frames that show the Centre.
//   cover   which of those frames stands for the film (else YouTube's
//           thumbnail)
//   to      the page about that work
//   external  the owner doesn't allow the video to play on other websites
//           (YouTube error 101/150): the slide shows stills and opens YouTube
export const FEATURED_FILMS = [
  { id: 'JVgO6pTn4jA', short: 'The Centre', title: 'Design Innovation Centre', area: 'The Centre', start: 34, to: '/about', cta: 'About the Centre' },
  { id: '_jiQ5xb13pE', short: 'Ramappa', title: 'Ramappa Project', area: 'Cultural heritage', start: 12, to: '/projects/telangana-cultural-heritage', cta: 'View project' },
  { id: 'hinNkP3qjLo', short: 'Drone Taxi', title: 'Drone Taxi', area: 'Air mobility', start: 10, to: '/projects/urban-air-mobility-safety-vr-study', cta: 'View project' },
  { id: 'gVAsxlgAvqw', short: 'Dhokra', title: 'Dhokra Casting', area: 'Craft', start: 14, to: '/research/virtual-museum-gond-artefacts-3d-printing', cta: 'View research' },
  { id: 'OxqstyCRBwU', short: 'Museum', title: 'Virtual Museum', area: 'Digital heritage', start: 8, to: '/research/virtual-museum-gond-artefacts-3d-printing', cta: 'View research' },
  { id: '2pRFgecS3js', short: 'Air Vehicles', title: 'World of PAVs', area: 'Air mobility', start: 10, to: '/research/autonomous-urban-air-mobility-visual-safety', cta: 'View research' },
  { id: 'K0GEoz2SyeE', short: 'DIC Meet', title: 'Fourth All India DIC Meet', area: 'National network', start: 10, to: '/conferences/fourth-all-india-dic-meet', cta: 'View the meet' },
  // DD News, "NextGen Bharat": the temple work is from 2:51 to the end
  { id: '7LqdRq2ODTQ', short: 'On Doordarshan', title: 'Heritage Preservation: Ramappa Temple', area: 'Featured on Doordarshan (DD News)', start: 171, from: 171, stills: [2, 3], cover: 2, to: '/projects/telangana-cultural-heritage', cta: 'View project' },
  // DD News, "NextGen Bharat": solar cooker, then aquaponics
  { id: '34m0rW9ksKc', short: 'Solar Cooker', title: 'Solar Cooker & Soilless Farming', area: 'DD News', start: 28, from: 28, stills: [2, 3], cover: 2, to: '/news/iit-hyderabad-students-sunlight-fish-waste', cta: 'Read the news' },
  // ETV Telangana, "Yuva" (in Telugu): the solar cooker. ETV blocks playback
  // on other sites; remove `external` if that changes.
  { id: '0ZaFamsr1iA', short: 'On ETV', title: 'Solar Cooker for Migrant Workers', area: 'Featured on ETV Telangana (Telugu)', external: true, stills: [2, 3], cover: 2, to: '/news/iit-hyderabad-students-sunlight-fish-waste', cta: 'Read the news' },
];
