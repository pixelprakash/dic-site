import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import '../styles/Practices.css';
import { responsive } from '../lib/img';

/* DIC Practices — the five ways the DIC hub works with schools, colleges and
   governments, delivered through The Institute of Human-Centred Design
   (HCD Institute). Content is static for now (not in the CMS).

   The reader picks one of five cards, each worded as something they want to do
   and saying who it is for; only that practice is shown below. Every practice is laid out the
   same way (what it is and its key facts, then the detail), so they can be
   compared. All five are in the page, so links and search engines reach them. */

const EMAIL = 'dic@hcd.institute';

const AUDIENCES = [
  { id: 'private', label: 'Private schools' },
  { id: 'govt-school', label: 'Government schools' },
  { id: 'college', label: 'Colleges and universities' },
  { id: 'public', label: 'Government and public bodies' },
];

// `for`: who each practice is built for; a string is the condition under which
// it applies to them (partly, or as a sponsor).
const PRACTICES = [
  {
    id: 'immersion',
    choice: 'Bring students to IIT Hyderabad',
    gives: 'A 5-day residential immersion programme',
    who: 'Schools and colleges',
    title: 'Immersion programmes at IIT Hyderabad',
    summary: 'Five residential days on the IIT campus, in the labs, with the people who build things.',
    for: { private: true, 'govt-school': true, college: true, public: 'through faculty training' },
    cta: 'Enquire about immersions',
    facts: [
      ['Duration', '5 days, residential'],
      ['Cohort', '30 students a month'],
      ['Stay', 'IIT Hyderabad guest house'],
      ['Credential', 'DIC, IIT Hyderabad certificate'],
    ],
  },
  {
    id: 'gov-schools',
    choice: 'Start a DIC in government schools',
    gives: 'A design node built on the labs schools already have',
    who: 'Education departments and government schools',
    title: 'Start a DIC in government schools',
    summary: 'A design innovation node inside the public school system, built on labs schools already have.',
    for: { 'govt-school': true, public: true },
    cta: 'Talk to us as a department',
    note: 'Engagements start with an MoU between the department and HCD-DIC.',
    facts: [
      ['Builds on', 'Atal Tinkering Labs'],
      ['Works with', 'State education departments and PM SHRI schools'],
      ['Training', 'Teachers trained at IIT Hyderabad'],
    ],
  },
  {
    id: 'hcd-lab',
    choice: 'Run a design lab in your school',
    gives: 'HCD Lab: a year-long programme for every student',
    who: 'Private and government schools',
    title: 'HCD Lab in schools',
    summary: 'A year-long design thinking and innovation programme that runs inside the school, for every student.',
    for: { private: true, 'govt-school': true },
    cta: 'Bring HCD Lab to your school',
    note: 'Fees are agreed per school, based on enrolment and faculty needed.',
    facts: [
      ['Grades', '5–8 and 9–12'],
      ['Cohort', '30 students'],
      ['Best start', 'Class 6'],
      ['Credential', 'DIC, IIT Hyderabad certificate'],
    ],
  },
  {
    id: 'design-centres',
    choice: 'Set up a design centre on campus',
    gives: 'Built in four stages, with the IIT hub behind you',
    who: 'Colleges and universities',
    title: 'Design education centres',
    summary: 'For colleges and universities that want to teach design, step by step, with the IIT hub behind them.',
    for: { college: true, public: 'as sponsor' },
    cta: 'Plan a centre with us',
    facts: [
      ['Route', 'Four stages, each proven before the next is funded'],
      ['Approach', 'The NID and IIT design education tradition'],
      ['Suits', 'Liberal arts, engineering and management campuses'],
    ],
  },
  {
    id: 'universal-design',
    choice: 'Make places and services accessible',
    gives: 'Universal design audits and certification',
    who: 'Public bodies, colleges and schools',
    title: 'Universal design practices',
    summary: 'Places, services and digital products that work for everyone, including persons with disabilities.',
    for: { private: 'campus audits', 'govt-school': 'campus audits', college: true, public: true },
    cta: 'Request an accessibility audit',
    facts: [
      ['Advises', 'Kerala State Commissionerate for Persons with Disabilities'],
      ['Experts from', "DIC IIT Hyderabad and MG University's School of Behavioural Sciences"],
      ['Covers', 'Buildings, public spaces and digital services'],
    ],
  },
];

// Immersion photos in two rows, in the order of a visit. Each row mixes wide
// (4:3) and tall (3:4) pictures at one height, so nothing is cropped.
const PHOTO_ROWS = [
  [
    ['immersion-talk', 'School students seated in a lecture hall, listening to a speaker'],
    ['immersion-workshop-tour', 'A group being shown a panel saw in the fabrication workshop'],
    ['immersion-studio', 'Students with two mentors in a design studio with a painted wall', true],
  ],
  [
    ['immersion-vr', 'A student trying a virtual reality headset and controllers', true],
    ['immersion-workshop', 'Students listening to an explanation on the workshop floor'],
    ['immersion-presentation', 'Students presenting their CivicWatch project beside a projected slide'],
  ],
];

// "Private schools, Colleges and universities (as sponsor)"
const forWhom = (p) =>
  AUDIENCES.filter((a) => p.for[a.id])
    .map((a) => (p.for[a.id] === true ? a.label : `${a.label} (${p.for[a.id]})`))
    .join(', ');

/* A real sequence (days, weeks, stages, levels), read left to right. */
function Steps({ label, items }) {
  return (
    <ol className="pr-steps" aria-label={label}>
      {items.map(([when, title, text]) => (
        <li key={when}>
          <span className="pr-steps__when">{when}</span>
          <h4>{title}</h4>
          <p>{text}</p>
        </li>
      ))}
    </ol>
  );
}

/* Things side by side that have no order. */
function Columns({ items }) {
  return (
    <div className="pr-cols">
      {items.map(([title, content]) => (
        <div key={title}>
          <h4>{title}</h4>
          {Array.isArray(content) ? (
            <ul className="pr-list">{content.map((c) => <li key={c}>{c}</li>)}</ul>
          ) : (
            <p>{content}</p>
          )}
        </div>
      ))}
    </div>
  );
}

function Photos() {
  return (
    <div className="pr-photos">
      {PHOTO_ROWS.map((row) => (
        <div className="pr-photos__row" key={row[0][0]}>
          {row.map(([name, alt, tall]) => (
            <img
              key={name}
              className={tall ? 'is-tall' : undefined}
              {...responsive(`/images/practices/${name}.webp`)}
              sizes={tall ? '(max-width: 560px) 50vw, 24vw' : '(max-width: 560px) 100vw, 40vw'}
              width={tall ? 1200 : 1600}
              height={tall ? 1600 : 1200}
              alt={alt}
              loading="lazy"
              decoding="async"
            />
          ))}
        </div>
      ))}
    </div>
  );
}

function Panel({ p, selected, onEnquire, extra, next, onNext, onBack, children }) {
  return (
    <section
      className="pr-panel"
      id={p.id}
      role="tabpanel"
      aria-labelledby={`${p.id}-tab`}
      hidden={selected !== p.id}
    >
      <button type="button" className="pr-back" onClick={onBack}>&uarr; All five options</button>
      <div className="pr-head">
        <div>
          <h2>{p.title}</h2>
          <p className="pr-head__summary">{p.summary}</p>
          {children[0]}
          <div className="pr-head__actions">
            <a className="btn" href="#enquire" onClick={onEnquire}>{p.cta}</a>
            {extra}
          </div>
          {p.note && <p className="pr-small">{p.note}</p>}
        </div>
        <dl className="pr-facts">
          {[...p.facts, ['For', forWhom(p)]].map(([term, value]) => (
            <div key={term}>
              <dt>{term}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      </div>
      {children.slice(1)}
      <button type="button" className="pr-next" onClick={() => onNext(next.id)}>
        <span>Next option</span>
        {next.choice} &rarr;
      </button>
    </section>
  );
}

export default function Practices() {
  const [selected, setSelected] = useState(PRACTICES[0].id);
  const [practice, setPractice] = useState(PRACTICES[0].title);
  const [copied, setCopied] = useState(false);
  const tabsRef = useRef(null);
  const { hash } = useLocation();

  const select = (id) => {
    setSelected(id);
    setPractice(PRACTICES.find((p) => p.id === id).title);
  };

  // picking a tab also puts it in the address, so it can be shared
  const choose = (id) => {
    select(id);
    window.history.replaceState(window.history.state, '', `#${id}`);
  };

  // a link to /practices#hcd-lab opens that tab
  useEffect(() => {
    const id = hash.slice(1);
    if (PRACTICES.some((p) => p.id === id)) {
      select(id);
    }
  }, [hash]);

  // a click also brings the detail into view if it opened below the fold
  const pick = (id) => {
    choose(id);
    window.requestAnimationFrame(() => {
      const panel = document.getElementById(id);
      if (panel.getBoundingClientRect().top < window.innerHeight * 0.6) return;
      // on a wide screen keep the cards in view; on a narrow one they are too tall
      (window.innerWidth >= 700 ? tabsRef.current : panel).scrollIntoView();
    });
  };

  const backToCards = () => {
    tabsRef.current?.scrollIntoView();
    document.getElementById(`${selected}-tab`)?.focus({ preventScroll: true });
  };

  // arrow keys move between the cards
  const onTabKey = (e) => {
    const i = PRACTICES.findIndex((p) => p.id === selected);
    const last = PRACTICES.length - 1;
    const to = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: last }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    const { id } = PRACTICES[(to + PRACTICES.length) % PRACTICES.length];
    choose(id);
    document.getElementById(`${id}-tab`)?.focus();
  };

  const goNext = (id) => {
    choose(id);
    tabsRef.current?.scrollIntoView();
    document.getElementById(`${id}-tab`)?.focus({ preventScroll: true });
  };

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(EMAIL);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard blocked: the address is on screen to copy by hand */
    }
  };

  const mailto = `mailto:${EMAIL}?subject=${encodeURIComponent(`DIC enquiry: ${practice}`)}&body=${encodeURIComponent(
    `Practice: ${practice}\nName:\nInstitution or department:\nCity and state:\nWhat we are looking for (number of students or schools, timelines, labs we already have):\n`,
  )}`;

  const props = (p) => ({
    p,
    selected,
    onEnquire: () => setPractice(p.title),
    next: PRACTICES[(PRACTICES.indexOf(p) + 1) % PRACTICES.length],
    onNext: goNext,
    onBack: backToCards,
  });
  const [immersion, govSchools, hcdLab, centres, universal] = PRACTICES;

  return (
    <div className="pr">
      <header className="page-header">
        <div className="page-header__accent" />
        <h1>Practices</h1>
        <p>Design thinking, taken from the IIT campus into every classroom.</p>
      </header>

      <section className="pr-picker" aria-labelledby="pr-picker-title" ref={tabsRef}>
        <h2 id="pr-picker-title">What would you like to do?</h2>
        <p>Choose one of the five. Its details appear below.</p>
        <div className="pr-tabs" role="tablist" aria-label="Practices">
          {PRACTICES.map((p) => (
            <button
              key={p.id}
              type="button"
              role="tab"
              id={`${p.id}-tab`}
              aria-controls={p.id}
              aria-selected={selected === p.id}
              tabIndex={selected === p.id ? 0 : -1}
              onClick={() => pick(p.id)}
              onKeyDown={onTabKey}
            >
              <span className="pr-card__choice">{p.choice}</span>
              <span className="pr-card__gives">{p.gives}</span>
              <span className="pr-card__who"><b>For</b> {p.who}</span>
              <span className="pr-card__state" aria-hidden="true">
                {selected === p.id ? 'Showing below ↓' : 'See details →'}
              </span>
            </button>
          ))}
        </div>
      </section>

      <Panel {...props(immersion)}>
        <p className="pr-intro">
          The Design Thinking, Entrepreneurship &amp; Innovation Certificate Programme brings school and college
          students to the DIC hub. They work in studios and labs, meet startups at the IIT Hyderabad incubator, and
          present their work to a jury of faculty and practitioners.
        </p>
        <div>
          <h3>The five days</h3>
          <Steps
            label="The five-day programme"
            items={[
              ['Day 1', 'Discover', 'Problem framing and ecosystem mapping.'],
              ['Day 2', 'Empathise', 'Field research with real users.'],
              ['Day 3', 'Prototype', 'Build, test and stress-test ideas.'],
              ['Day 4', 'Industry', 'Incubator visit: drone and space-tech startups, how to register a company.'],
              ['Day 5', 'Jury', 'Studio visit and the Grand Jury pitch.'],
            ]}
          />
        </div>
        <div>
          <h3>Who can come</h3>
          <Columns
            items={[
              ['School edition', 'For students in Grades 9–12 exploring engineering, design, management or starting a company.'],
              ['College edition', 'For undergraduates who want hands-on design and innovation practice at an IIT.'],
              ['Faculty training', 'Five days at the DIC hub, once a quarter, so teachers can run design thinking in their own classrooms.'],
            ]}
          />
        </div>
        <div>
          <h3>Students at the DIC hub</h3>
          <Photos />
          <p>
            Labs students visit include AR/VR immersion, autonomous vehicles and drones, and space technology. Alumni
            get DIC alumni status, invitations to later immersions and reserved seats at DIC workshops.
          </p>
        </div>
      </Panel>

      <Panel {...props(govSchools)}>
        <p className="pr-intro">
          NEP 2020 asks schools to build design thinking and innovation into learning. Many government schools already
          have an Atal Tinkering Lab but no structured curriculum or trained mentors to use it. The DIC hub works with
          state education departments and PM SHRI schools to turn those labs into DIC school nodes.
        </p>
        <div>
          <h3>Who provides what</h3>
          <Columns
            items={[
              ['The department', ['Selection of schools and clusters', 'Lab space or existing ATL', 'Teachers released for training', 'A nodal officer for the programme']],
              ['DIC and HCD', ['The DIC curriculum and course book', 'Teacher training at IIT Hyderabad', 'Mentoring by DIC faculty and IIT alumni', 'Juries, certification and impact research']],
            ]}
          />
        </div>
        <div>
          <h3>Research built in</h3>
          <p>
            PhD scholars at the DIC hub study how design thinking changes student aptitude over time. Findings from
            government school nodes feed into an India innovation curriculum strategy and improve the course materials.
          </p>
        </div>
      </Panel>

      <Panel {...props(hcdLab)}>
        <p className="pr-intro">
          HCD Labs is the DIC hub&rsquo;s school programme. It uses the school&rsquo;s design lab or Atal Tinkering
          Lab, or helps the school set one up with vendors. DIC faculty, design practitioners and IIT alumni teach it,
          and school teachers join the workshop and co-mentor the projects.
        </p>
        <div>
          <h3>Each semester</h3>
          <Steps
            label="One semester"
            items={[
              ['Week 1', '5-day workshop', 'Design thinking and innovation, hands-on.'],
              ['Next 3 weeks', 'Classroom project', '20 hours of guided project work, the standard NID project time.'],
              ['End', 'Jury', 'External review.'],
            ]}
          />
        </div>
        <div>
          <h3>What the school gets</h3>
          <ul className="pr-list">
            <li>Runs continuously so every student in the school takes part</li>
            <li>Course book: <i>Introduction to Design Thinking and Innovation</i></li>
            <li>Selected projects move to pre-incubation</li>
            <li>Students mentored toward IITs and premier design and business schools</li>
          </ul>
        </div>
      </Panel>

      <Panel
        {...props(centres)}
        extra={<Link className="pr-link" to="/nodal#apply">Or apply to become a DIC node</Link>}
      >
        <p className="pr-intro">
          Building a design school takes faculty, studios, curriculum and a track record. HCD Institute helps
          institutions build these in stages, so each step proves itself before the next one is funded.
        </p>
        <div>
          <h3>Four stages</h3>
          <Steps
            label="Four stages to a design education centre"
            items={[
              ['Stage 1', 'Student immersions', 'Cohorts attend DIC immersions at IIT Hyderabad.'],
              ['Stage 2', 'HCD centre on campus', 'A studio and lab with a DIC-linked programme.'],
              ['Stage 3', 'Faculty development', 'Your own faculty trained to teach design.'],
              ['Stage 4', 'Degree programmes', 'Certificates, diplomas, then a B.Des in design thinking and AI-integrated design.'],
            ]}
          />
        </div>
        <div>
          <h3>What we help with</h3>
          <Columns
            items={[
              ['Curriculum', 'Programme design and curriculum review, benchmarked against NID and IIT programmes.'],
              ['Spaces', 'Planning of studios, maker labs and skill-training and product centres.'],
              ['Network', 'Entry into the DIC network as a node, with access to the IIT Hyderabad hub.'],
            ]}
          />
        </div>
      </Panel>

      <Panel {...props(universal)}>
        <p className="pr-intro">
          HCD Institute runs the universal design and accessibility practice for the DIC hub, and brings experts from
          IIT Hyderabad and MG University to each engagement.
        </p>
        <div>
          <h3>What we do</h3>
          <Columns
            items={[
              ['Audit and certification', 'Accessibility audits of buildings, public spaces, digital services, wayfinding and information.'],
              ['Education', 'A Certificate in Universal & Human-Centred Design being developed with MG University, for architects, designers, doctors and civil servants.'],
              ['Government digital accessibility', 'Assessment, roadmaps and testing with disabled users, for public-sector websites and services.'],
              ['International', 'Readiness audits against the Dubai Universal Design Code and other national standards.'],
            ]}
          />
          <p>
            Audits run through HCD Institute&rsquo;s{' '}
            <a href="https://hcd.institute/universal-access" target="_blank" rel="noopener noreferrer">Universal Access</a>{' '}
            practice.
          </p>
        </div>
        <div>
          <h3>Certification levels</h3>
          <Steps
            label="Certification levels"
            items={[
              ['Level 1', 'Compliant', 'Meets the legal floor in India: RPwD Act 2016 and the Harmonised Guidelines.'],
              ['Level 2', 'Universal', 'Goes beyond compliance, tested with real users across abilities.'],
              ['Level 3', 'Design for All', 'Meets the best international standards, such as EU benchmarks.'],
            ]}
          />
          <p className="pr-small">
            Standards referred to: RPwD Act 2016, Harmonised Guidelines 2021, WCAG 2.2, EN 301 549 and ISO 21542.
          </p>
        </div>
      </Panel>

      <p className="pr-delivered">
        Delivered through The Institute of Human-Centred Design (
        <a href="https://hcd.institute" target="_blank" rel="noopener noreferrer">HCD Institute</a>, est. 2011), which
        designs the curricula, trains facilitators and runs the programmes for the DIC hub. The hub works under the
        National Initiative for Design Innovation, Ministry of Education, Govt. of India.
      </p>

      <section className="pr-enquire" id="enquire" aria-labelledby="pr-enquire-title">
        <div className="pr-enquire__inner">
          <div>
            <h2 id="pr-enquire-title">Start with a conversation</h2>
            <p>Tell us which practice interests you. The HCD Institute team replies on behalf of the DIC hub.</p>
            <p className="pr-enquire__lead">In your email, mention:</p>
            <ul className="pr-list">
              <li>Your institution, city and state</li>
              <li>The number of students or schools</li>
              <li>Your timeline, and labs you already have</li>
            </ul>
          </div>
          <div className="pr-enquire__panel">
            <label htmlFor="pr-practice">Practice</label>
            <select id="pr-practice" value={practice} onChange={(e) => setPractice(e.target.value)}>
              {PRACTICES.map((p) => <option key={p.id}>{p.title}</option>)}
            </select>
            <a className="btn" href={mailto}>Write the email</a>
            <p className="pr-enquire__address">
              <span>{EMAIL}</span>
              <button type="button" className="pr-copy" onClick={copyEmail}>
                {copied ? 'Copied' : 'Copy address'}
              </button>
              <span className="sr-only" aria-live="polite">{copied ? 'Email address copied' : ''}</span>
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
