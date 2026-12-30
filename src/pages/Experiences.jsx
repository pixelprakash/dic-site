import { useState } from 'react';
import ChemistryModal from '../components/ChemistryModal';
import DragonflyModal from '../components/DragonflyModal';
import GondMuseumModal from '../components/GondMuseumModal';
import KalpaguruModal from '../components/KalpaguruModal';
import MedakModal from '../components/MedakModal';
import RamappaModal from '../components/RamappaModal';
import { EXPERIENCES } from '../data/experiencesData';
import { responsive } from '../lib/img';
import '../styles/Experiences.css';

// What opens each place, by its id. The 3D itself is only fetched when it is opened.
const MODALS = {
  'ramappa-temple': RamappaModal,
  'medak-cathedral': MedakModal,
  'kalpaguru-temple': KalpaguruModal,
  'chemistry-lab': ChemistryModal,
  'dragonfly-air-taxi': DragonflyModal,
  'gond-virtual-museum': GondMuseumModal,
};

function Experience({ id, title, text, image, above }) {
  const [open, setOpen] = useState(false);
  const Modal = MODALS[id];
  return (
    <article className="experience" id={id}>
      <img
        className="experience__img"
        {...responsive(image)}
        sizes="(max-width: 760px) 100vw, 45vw"
        alt=""
        loading={above ? 'eager' : 'lazy'}
        decoding="async"
      />
      <h2>{title}</h2>
      <p>{text}</p>
      {/* the button covers the whole card, so the picture launches it too */}
      <button type="button" className="btn experience__launch" onClick={() => setOpen(true)}>
        Launch the experience<span className="sr-only">: {title}</span> <span aria-hidden="true">&rarr;</span>
      </button>
      <Modal isOpen={open} onClose={() => setOpen(false)} />
    </article>
  );
}

export default function Experiences() {
  return (
    <>
      <div className="page-header">
        <div className="page-header__accent" />
        <h1>Experiences</h1>
        <p>3D places made by DIC for the Oculus headset, now open to walk around in your browser.</p>
      </div>

      <section className="experiences" aria-label="All experiences">
        <p className="experiences__how">
          Each one opens on this page, on a computer or a phone. To step inside with a headset, open
          this page in the headset&rsquo;s own browser and choose Enter VR.
        </p>
        <div className="experiences__grid">
          {EXPERIENCES.map((e, i) => <Experience key={e.id} {...e} above={i < 2} />)}
        </div>
      </section>
    </>
  );
}
