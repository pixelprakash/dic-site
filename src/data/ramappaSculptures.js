// The twelve bracket figures and the inscription pillar of the Ramappa Temple
// experience. Everything here was recovered from the original Unity/Quest app
// (Ramappa_Test_2.apk): which figure opens which panel, the panel texts and the
// two photographs on each. The texts are the app's own, with stray line breaks
// removed; panel titles are spelled the way the texts spell the same terms.
//
// `node` is the sculpture's name in public/models/ramappa/ramappa.glb, `side`
// the face of the temple it looks out from and `from` a spot (x, z) with a clear
// view of it, where the list of sculptures takes you.
//
// Two departures from the app:
// - The texts of l_s_4t and r_s_4t were the wrong way round. The one describing a
//   bow, an arrow and a creeper canopy belongs to r_s_4t, which has all three.
// - The inscription pillar's own text was never written (its panel repeated the
//   first figure's), so that one text is new.
export const SCULPTURES = [
  {
    node: 'r_s_1t',
    from: [19.96, 0.11],
    side: 'right',
    title: 'Chitraputrika in Shaivasthanaka',
    photos: ['/images/ramappa/chitraputrika-1b.webp', '/images/ramappa/chitraputrika-1.webp'],
    text: [
      'The Chitraputrika in Shaivasthanaka is a flexible dancer who performs complex movements with ease (NR V 141 P 374). A trained danseuse, she ends her performance in the Shaivasthanaka — a desi sthanka described by Jayapa Senani in Desi Prasamsa, praising the Telangana dance form (NR V 23 P 310). Graceful and fluid, she sways her waist and raises her hands in mayura hastas (peacock gestures), while a drummer plays the mrudanga intensely. The sculpture beautifully captures pure dance, representing the Kakatiya Telangana School of art. She is richly adorned with jewels — a central head pendant, kanthabharana, kanthi, long vyjayanti hara, waist ornaments, kadaga, and anklets that sway with her movement.',
    ],
  },
  {
    node: 'l_s_4t',
    from: [-20.27, 0.32],
    side: 'left',
    title: 'Chitraputrika in Ardha Svastika Karana',
    photos: ['/images/ramappa/chitraputrika-2.webp', '/images/ramappa/chitraputrika-2b.webp'],
    text: [
      'The Chitraputrika in Ardha Svastika Karana depicts a dancer in a still pose after performing the Svastika Marga Karana. Her right leg crosses in front in a clear svastika stance, while the twisted left leg and bent waist create graceful tension. This difficult pose bears the body’s full weight on the twisted legs. The right hand follows the body’s curve in ardhasvastika, and her turned face with expressive eyes adds serene beauty. Adorned in typical Telangana style, this sculpture is one of the few preserved intact.',
    ],
  },
  {
    node: 'r_s_4t',
    from: [19.57, -7.18],
    side: 'right',
    title: 'Chitraputrika in Svastika Karana',
    photos: ['/images/ramappa/chitraputrika-3.webp', '/images/ramappa/chitraputrika-3b.webp'],
    text: [
      'The Chitraputrika in Svastika Karana is a graceful figurine in a clear crossed-leg (svastika) pose. She holds a long bow on her slender left shoulder and an arrow in her right hand, depicting a charming princess in a hunting stance. Standing under a latakunja (creeper canopy), she is framed by delicate foliage. Her curled front locks and two-tiered round bun form a free-style coiffure. Exuding Utsaha (energy and pride), she shows steadiness, boldness, puffed cheeks, and a proud head tilt, with eyelids in the Vikasa gesture. Her large Rajaka earrings, choker, and long necklace enhance her regal presence.',
    ],
  },
  {
    node: 'r_s_3t',
    from: [21.07, -5.78],
    side: 'right',
    title: 'Mohini, the Enchantress',
    photos: ['/images/ramappa/chitraputrika-4.webp', '/images/ramappa/chitraputrika-4b.webp'],
    text: [
      'The Chitraputrika – Mohini, the Enchantress represents the ideal woman. A beam in the rangabhumika depicts the episode of Mohini distributing nectar to the devatas and danavas. Her ornaments and girdles are elegant yet restrained, reflecting pride in her charm. With bent waist and turned feet, she appears as a dancer performing in the lasya style. Her feet are in Urdhojanu chari with bent knees (Ksipta), and her hands play the mardala, suggesting rhythmic grace. Her serene expression conveys dignity and maturity, while her flowing dukula (veil) enhances the sense of movement.',
    ],
  },
  {
    node: 'l_s_2t',
    from: [-21.76, -5.38],
    side: 'left',
    title: 'Dancer in Tribhanga',
    photos: ['/images/ramappa/chitraputrika-5b.webp', '/images/ramappa/chitraputrika-5.webp'],
    text: [
      'The dancer has just finished a performance, resting her right hand on her head in a graceful kartarimukha hasta, with finely detailed fingers and manicured nails. Her left leg is lifted to the knee level of the right, forming a desi sthanaka (ekapada) rather than any classical Karana. The sculptor captures a moment of interim movement in elegant tribhanga, with minimal kati (waist) bend. Her slightly tilted head, bright smile, and wide eyes exude poise and confidence. Surrounded by mrdanga, flute, and hudduka players, she embodies rhythmic grace. Her distinct ornaments enhance rather than hide her crisp contours and full form, making this sculpture a true masterpiece of expression and balance.',
    ],
  },
  {
    node: 'r_s_2t',
    from: [21.36, -1.39],
    side: 'right',
    title: 'Gaundali Nartaki',
    photos: ['/images/ramappa/chitraputrika-6.webp', '/images/ramappa/chitraputrika-6b.webp'],
    text: [
      'This nartaki, skilled in both dance and music, is shown playing a drum in motion. Her right hand is broken, while the left adjusts the twine controlling the sound. She is accompanied by mardala and cymbals, performing gentle lasyanga movements. Known as a Gaundali, she sings and plays the Trivali percussion while dancing, a style that later influenced Chalukyan, Hoysala, and Kakatiya sculptures. Her swirling motion and flowing veils convey rhythmic grace.',
      'Below her, a panel depicts the Perani dance of medieval Karnataka and Telangana performed by male dancers with white ash-covered bodies and anklet bells. The Perani requires skill in tala and voice, and features five elements: Garbha (control of anklet sound), Vismna (leaps and spins), Bhaoasraya (comic imitation), Kavichara (heroic portrayal), and Gita (melodious singing).',
    ],
  },
  {
    node: 'f_s_4t',
    from: [-4.08, -22.79],
    side: 'front',
    title: 'Kirati, the Huntress',
    photos: ['/images/ramappa/chitraputrika-7.webp', '/images/ramappa/chitraputrika-7b.webp'],
    text: [
      'This sculpture depicts a huntress, possibly Parvati as Kirati from the Kiratarjuna tale. She stands confidently poised for the hunt, holding a bow firmly and an arrow in lata hasta. Her Avahitta gait, with unrooted front toes, suggests continuous movement. The hairstyle and facial makeup reflect her wild, fearless spirit.',
      'As she moves barefoot through the forest, she steps on a thorn and winces in pain. Her companion gently removes it, after which she rests gracefully with one folded leg. Her floral patterned attire, flowing veil, and fine jewelry enhance her elegance and vitality. This is a celebrated depiction of Chenchu women of Telangana, known for their hunting skill. The abstract tree with dense foliage evokes the forest setting, completing this dynamic and expressive composition.',
    ],
  },
  {
    node: 'f_s_3t',
    from: [-4.6, -23.01],
    side: 'front',
    title: 'Dancer in Ekapadanchitakarana',
    photos: ['/images/ramappa/chitraputrika-8.webp', '/images/ramappa/chitraputrika-8b.webp'],
    text: [
      'This bracket figure, captured in a swaying motion, displays exceptional mastery in dance. The pose reflects a continuous movement of ekapadanchitakarana, with hands in kartarimukha hasta swirling gracefully. Her upper body bends to the right, neck turns with the left-hand motion, and the lower limbs form a perfect tribhanga. Nearby, mrudanga and mardala players mark the sama rhythm. Her jewelry, garments, and haras move gently with her rhythm, while her parted lips and visible teeth suggest she is singing while dancing. Remarkably, this sculpture remains completely intact, preserving its original beauty.',
    ],
  },
  {
    node: 'l_s_1t',
    from: [-20.37, -7.26],
    side: 'left',
    title: 'Kapi Kupite',
    photos: ['/images/ramappa/chitraputrika-9.webp', '/images/ramappa/chitraputrika-9b.webp'],
    text: [
      'Though not strictly a dance pose, this figure reflects a dancer’s posture. The crossed shanks create a graceful kati flexion, forming a beautiful tribhanga. The raised hand in pataka hasta drives away a mischievous monkey, while the other hand naturally holds the sari’s end. The stance is desi rather than margi, corresponding to Uruveni Cari, a type of desi Bhumi Cari, depicted with striking accuracy. Her loosely plaited hair, loosened by movement, and front ringlets enhance her lively charm. An oversized lotus-shaped earring accentuates her profile. The masterful detailing in ornaments and contours highlights expert craftsmanship. The scene of the lady’s playful struggle with the monkey, despite the chauri bearer’s failed attempt to help, conveys grace, humor, and subtle eroticism.',
    ],
  },
  {
    node: 'l_s_3t',
    from: [-21.81, -1.63],
    side: 'left',
    title: 'Lasyanga, a Beauty at Ease',
    photos: ['/images/ramappa/chitraputrika-10.webp', '/images/ramappa/chitraputrika-10b.webp'],
    text: [
      'This eye-catching bracket figure is natural in its movement. There is continuity and life in the movement. The stance is casual and the girl\'s thigh is twisted. Her feet are dropped back. The Ksipta of left knee is clear. The dancer is supported by a mardala player. The girdles and the anklets are prominently carved. The face has ethnic features, but the hands of the sculpture are mutilated.',
    ],
  },
  {
    node: 'f_s_2t',
    from: [1.58, -26.86],
    side: 'front',
    title: 'Yogini, the Mendicant',
    photos: ['/images/ramappa/chitraputrika-11.webp', '/images/ramappa/chitraputrika-11b.webp'],
    text: [
      'The Yogini cult played a vital role in medieval India, with temples dedicated to Yoginis, forms of Parvati embodying her mendicant life. Revered and supported during their travels, some were women dedicated to God who lived as wanderers. They wore high-heeled padukas for forest paths and carried flywhisks for utility. This Yogini stands gracefully under a tree, her slender waist and tapering legs reflecting classical beauty. A monkey leaps toward her but is stopped by the wand in her hand. Her detailed drapery, ornaments, and elegant poise highlight the sculptor’s skill and the serene strength of the wandering Yogini.',
    ],
  },
  {
    node: 'f_s_1t',
    from: [3.47, -23.42],
    side: 'front',
    title: 'Nagini',
    photos: ['/images/ramappa/chitraputrika-12.webp', '/images/ramappa/chitraputrika-12b.webp'],
    text: [
      'The Nagini cult was a notable tradition in medieval culture. Naginis served as spies for their masters and were often identified as Visakanyas—beautiful women said to possess snake venom. This Visakanya is shown holding a serpent, with another coiled around her thighs, standing gracefully in Samapada. Her curved waist, half-open eyes, and arched brows express Srngara bhava. At the Rudreshvara temple, various Nagini sculptures appear in different poses and groupings. Usually depicted nude with minimal ornaments, they are adorned with multiple hooded snakes forming part of their aharya, embodying both allure and mystic power.',
    ],
  },
  {
    node: 'inscriptionpillar',
    from: [-18.46, -23.01],
    title: 'Inscription Pillar',
    photos: [],
    text: [
      'The inscribed pillar beside the temple records its founding in 1213 CE by Recherla Rudra, a general of the Kakatiya king Ganapati Deva.',
    ],
  },
]
