// The five films of the Gond Virtual Museum, from DIC's app, under the titles they have
// there. They play on two screens in the museum (lib/gond/films.js) and, on the page, over
// the whole window.
const film = (name, title, short) => ({ title, short, file: `/videos/gond/${name}.mp4`, still: `/images/gond/films/${name}.webp` })

export const DOCUMENTARIES = [
  film('nagoba_jatra', 'Nagoba Jatra Festival — Gond Documentary Trailer', 'Nagoba Jatra Festival'),
  film('dandari_gussadi', 'Dandari Gussadi', 'Dandari Gussadi'),
  film('dhokra_casting_trailer', 'Dhokra Casting (Trailer)', 'Dhokra Casting (trailer)'),
  film('thotis_traditions', 'Thotis and Their Age-Old Traditions', 'Thotis and Their Age-Old Traditions'),
  film('dhokra_casting_digital_preservation', 'Dhokra Casting — Digital Preservation of Indian Arts and Crafts', 'Dhokra Casting: digital preservation'),
]
