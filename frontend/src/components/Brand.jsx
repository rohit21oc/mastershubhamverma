import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Award, ChevronLeft, ChevronRight } from 'lucide-react';
import { cx } from '../utils';
import { Heading } from './Editorial';
import { Lightbox } from './ui';

/* Personal-brand sections for the homepage. Everything here is editable in Admin > Achievements & Press and Admin > About us & owner.
   The starter content below comes from the owner's own certificates, newspaper clippings and bio. */

export const HERO_DEFAULT = {
  role: 'Shattered Glass Artist & Designer',
  quote: 'Even broken pieces can create something beautiful.',
  bio: 'Master Shubham Verma is an architectural designer, artist and NIFT graduate from Patna, Bihar, and a Grand Master of the Asia Book of Records. His portrait of Lord Ganesha on a car windshield, made from shattered glass, was recognised by the India Book of Records and the Asia Book of Records. For him, creativity means making something meaningful, with care for nature, for every living being and for the roots he comes from.',
};

import { DEFAULT_ARTICLES } from './articles';
import { DEFAULT_NEWS, DEFAULT_VIDEOS } from './media';
import { NewsLinks } from './Media';

export const DEFAULT_LISTS = {
  articles: DEFAULT_ARTICLES,
  achievements: [
    { image: '/brand/cert-india-book-of-records.webp', org: 'India Book of Records', title: 'Largest portrait of Lord Ganesha made on car front windshield glass',
      detail: 'A 29 × 40 inch portrait made from broken windshield glass pieces, confirmed on 4 February 2022.', date: 'Certificate dated 11 February 2022' },
    { image: '/brand/cert-asia-book-of-records.webp', org: 'Asia Book of Records', title: 'Grand Master: large-size portrait of Lord Ganesha on car windshield glass',
      detail: 'A 29 × 40 inch portrait made from broken windshield glass pieces, with a brush, cello tape, quick fix glue, a glass cutter and an angle grinder. Listed on the Asia Book of Records website.',
      date: 'Confirmed 24 August 2026', link: 'https://www.asiabookofrecords.com/grand-master-shubham-verma/' },
    { image: '/brand/worldkings-top-records-2026.webp', org: 'WorldKings Top Records 2026', title: 'Grandmaster kit and WorldKings Top Records 2026',
      detail: 'Received with the Grandmaster certification: a medal, a commemorative pen and the WorldKings Top Records 2026 book.', date: '' },
  ],
  works: [
    { image: '/brand/work-ashoka-emblem.webp', title: 'Satyameva Jayate', detail: 'The Ashoka emblem engraved on shattered glass in a gold frame.' },
    { image: '/brand/work-ganesha.webp', title: 'Ganesha on glass', detail: 'Lord Ganesha drawn on broken windshield glass, the work behind the record.' },
  ],
  news: DEFAULT_NEWS,
  videos: DEFAULT_VIDEOS,
  press: [
    { image: '/brand/press-1.webp', title: 'Newspaper feature on his glass art', detail: 'Shubham Verma gives shape to waste glass.' },
    { image: '/brand/press-2.webp', title: 'Newspaper report on the India Book of Records artwork', detail: '' },
    { image: '/brand/press-3.webp', title: 'Newspaper profile on his interior designing work', detail: '' },
    { image: '/brand/press-exam-book.webp', title: 'Asked about in a Bihar current affairs book', detail: 'A question on the India Book of Records entry for shattered glass art.' },
  ],
  moments: [
    { image: '/brand/moment-record-kits.webp', title: 'With the record kits', detail: 'The India Book of Records and Asia Book of Records kits.' },
    { image: '/brand/moment-grandmaster.webp', title: 'Grandmaster certification', detail: 'Asia Book of Records.' },
    { image: '/brand/moment-presenting-artwork.webp', title: 'Presenting a glass artwork', detail: 'A framed shattered-glass artwork presented to a senior police officer.' },
    { image: '/brand/moment-studio-office.webp', title: 'At the studio', detail: 'Seated beneath the brand plate.' },
    { image: '/brand/moment-carving.webp', title: 'Carving a portrait on glass', detail: 'Every line is worked by hand on broken glass.' },
    { image: '/brand/moment-fashion.webp', title: 'Fashion show moments', detail: 'From the design side of the journey.' },
  ],
  journey: [
    { title: 'Born in Bihar', detail: 'Master Shubham Verma was born on 21 March 1995 in Paschim Singhbhum, Bihar, and studied at Delhi Public School, Dhanbad.' },
    { title: 'Design education', detail: 'Graduated from NIFT Patna as a Fashion & Lifestyle Accessory Designer, then worked as a design consultant for state governments and private organisations.' },
    { title: 'A change of path', detail: 'During the Corona pandemic he left his job to follow his passion.' },
    { title: 'Learning from waste', detail: 'Inspired by Swiss artist Simon Berger, he collected waste car windshield glass from a local dumpyard and practised on it, piece by piece.' },
    { title: 'A national record', detail: 'His third masterpiece became his first national record, certified by the India Book of Records and Navbharat Rashtriya Gyanpeeth.' },
  ],
};

/** Saved list from Admin, or the starter content while it is still empty. */
export const listOf = (settings, key) => {
  const saved = settings?.highlights?.[key];
  return saved?.length ? saved : DEFAULT_LISTS[key];
};

/** Click-to-enlarge: tapping a photo opens it full size in a popup (arrows / Esc to browse and close). */
function useViewer(items) {
  const imgs = useMemo(() => items.filter((x) => x.image), [items]);
  const list = useMemo(() => imgs.map((x) => ({ url: x.image, alt: x.title || x.org || '', title: [x.org, x.title].filter(Boolean).join(' · ') })), [imgs]);
  const [i, setI] = useState(null);
  return {
    open: (x) => setI(imgs.indexOf(x)),
    node: <Lightbox items={list} index={i} onClose={() => setI(null)} onIndex={setI} />,
  };
}
function Zoomable({ item, viewer, className, children }) {
  return (
    <button type="button" onClick={() => viewer.open(item)} aria-label={`View larger: ${item.title || item.org || 'photo'}`} className={cx('block w-full cursor-zoom-in text-left', className)}>
      {children}
    </button>
  );
}

/** Home gallery: full uncropped photos in a masonry, tap to enlarge. */
export function GalleryMosaic({ items }) {
  const viewer = useViewer(items);
  return (
    <>
      <div className="columns-2 gap-3 md:columns-3 md:gap-5">
        {items.map((g, n) => (
          <div key={g.key || n} style={{ '--i': n % 3 }} className="stagger mb-3 break-inside-avoid md:mb-5">
            <Zoomable item={g} viewer={viewer} className="overflow-hidden bg-sand">
              <img src={g.image} alt={g.alt || g.title || ''} loading="lazy" className="block h-auto w-full transition-transform duration-[1200ms] ease-out hover:scale-[1.03]" />
            </Zoomable>
          </div>
        ))}
      </div>
      {viewer.node}
    </>
  );
}

const trim = (s, n) => (s && s.length > n ? `${s.slice(0, n).replace(/\s+\S*$/, '')}…` : s);

/* ---------- 1. First look: brand name on top, photo on the left, text on the right ---------- */
/** Photo area of the hero: one photo, or a slider when several are added in Admin > Homepage. */
function HeroPhotos({ photos, alt }) {
  const [i, setI] = useState(0);
  const n = photos.length;
  useEffect(() => {
    if (n < 2 || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined;
    const t = setInterval(() => setI((x) => (x + 1) % n), 6000);
    return () => clearInterval(t);
  }, [n, i]);
  const go = (d) => setI((x) => (x + d + n) % n);
  const cur = photos[i % n] || {};
  // arrows stay hidden; hover / tap / focus shows them and they fade out again after 2 seconds of no activity
  const [arrows, setArrows] = useState(false);
  const hideTimer = useRef(null);
  const reveal = () => { setArrows(true); clearTimeout(hideTimer.current); hideTimer.current = setTimeout(() => setArrows(false), 2000); };
  useEffect(() => () => clearTimeout(hideTimer.current), []);
  const arrowCls = `absolute top-1/2 z-10 grid h-8 w-8 before:absolute before:-inset-2 before:content-[''] -translate-y-1/2 place-items-center border border-canvas/50 bg-choc/60 text-canvas backdrop-blur-sm transition-[opacity,colors] duration-300 hover:bg-canvas hover:text-choc focus-visible:opacity-100 ${arrows ? 'opacity-100' : 'pointer-events-none opacity-0'}`;
  if (!n) return <div aria-hidden="true" className="mx-auto aspect-[4/5] w-full max-w-sm bg-charcoal md:col-span-5 md:max-w-none" />;
  return (
    <div className="relative mx-auto w-full max-w-sm md:col-span-5 md:max-w-none" aria-roledescription={n > 1 ? 'carousel' : undefined}>
      <div className="load-clip relative aspect-[4/5] overflow-hidden bg-charcoal" onMouseEnter={reveal} onMouseMove={reveal} onClick={reveal} onTouchStart={reveal} onFocus={reveal}>
        {photos.map((p, k) => (
          <img key={`${p.src}${k}`} src={p.src} alt={k === i % n ? (p.caption || alt) : ''} aria-hidden={k !== i % n} fetchPriority={k === 0 ? 'high' : undefined} loading={k === 0 ? undefined : 'lazy'}
            className={`absolute inset-0 h-full w-full object-cover object-top transition-opacity duration-700 ${k === i % n ? 'opacity-100' : 'opacity-0'}`} />
        ))}
        {cur.caption && <p className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent px-4 pb-4 pt-10 text-sm text-canvas">{cur.caption}</p>}
        {n > 1 && (
          <>
            <button onClick={() => go(-1)} aria-label="Previous photo" className={`${arrowCls} left-2`}><ChevronLeft size={16} /></button>
            <button onClick={() => go(1)} aria-label="Next photo" className={`${arrowCls} right-2`}><ChevronRight size={16} /></button>
          </>
        )}
      </div>
      {n > 1 && (
        <div className="mt-4 flex justify-center gap-1" role="tablist" aria-label="Choose photo">
          {photos.map((_, k) => <button key={k} onClick={() => setI(k)} role="tab" aria-selected={k === i % n} aria-label={`Photo ${k + 1}`} className="grid h-6 w-6 place-items-center"><span className={`block h-2 rounded-full transition-all ${k === i % n ? 'w-6 bg-antique' : 'w-2 bg-canvas/40'}`} /></button>)}
        </div>
      )}
      <span aria-hidden="true" style={{ '--d': 6 }} className="load-up pointer-events-none absolute -bottom-3 -right-3 -z-10 h-full w-full border border-antique/70" />
    </div>
  );
}

function Crown() {
  return <img src="/brand/crown-ruby.webp" alt="" width="640" height="406" decoding="async" className="mx-auto h-12 w-auto md:h-[4.5rem]" />;
}

/* Metallic gold frame around crown + name (see .gold-frame in index.css): corner scrolls and edge diamonds */
function Scroll({ className }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 80 80" className={className} fill="none" strokeLinecap="round">
      <path d="M5 76C5 36 36 5 76 5" stroke="url(#gf-grad)" strokeWidth="3" />
      <path d="M15 76C15 44 44 15 76 15" stroke="url(#gf-grad)" strokeWidth="1.5" />
      <path d="M24 30c0-9 9-13 15-9s4 12-3 12-8-7-3-9" stroke="url(#gf-grad)" strokeWidth="2.2" />
      <path d="M14 46c-6 0-9 7-5 11s11 2 11-4-6-6-8-3" stroke="url(#gf-grad)" strokeWidth="2.2" />
      <path d="M46 14c0-6 7-9 11-5s2 11-4 11-6-6-3-8" stroke="url(#gf-grad)" strokeWidth="2.2" />
      <circle cx="30" cy="27" r="2.2" fill="url(#gf-grad)" />
    </svg>
  );
}

function GoldFrame({ children }) {
  const diamond = 'absolute h-2.5 w-2.5 rotate-45 bg-[#e8c898] shadow-[0_0_0_1px_#9a7243]';
  return (
    <div className="gold-frame mx-auto w-full max-w-3xl px-4 pb-6 pt-5 sm:px-10 md:px-14 md:pb-8 md:pt-6">
      <svg aria-hidden="true" width="0" height="0" className="absolute">
        <defs>
          <linearGradient id="gf-grad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#f6dcb0" /><stop offset=".35" stopColor="#b48a55" /><stop offset=".6" stopColor="#f1d4a6" /><stop offset="1" stopColor="#9a7243" />
          </linearGradient>
        </defs>
      </svg>
      <Scroll className="pointer-events-none absolute -left-1 -top-1 h-12 w-12 md:h-20 md:w-20" />
      <Scroll className="pointer-events-none absolute -right-1 -top-1 h-12 w-12 -scale-x-100 md:h-20 md:w-20" />
      <Scroll className="pointer-events-none absolute -bottom-1 -left-1 h-12 w-12 -scale-y-100 md:h-20 md:w-20" />
      <Scroll className="pointer-events-none absolute -bottom-1 -right-1 h-12 w-12 -scale-100 md:h-20 md:w-20" />
      <span aria-hidden="true" className={`${diamond} left-1/2 -top-[7px] -ml-[5px]`} />
      <span aria-hidden="true" className={`${diamond} left-1/2 -bottom-[7px] -ml-[5px]`} />
      <span aria-hidden="true" className={`${diamond} -left-[7px] top-1/2 -mt-[5px]`} />
      <span aria-hidden="true" className={`${diamond} -right-[7px] top-1/2 -mt-[5px]`} />
      {children}
    </div>
  );
}

export function BrandHero({ owner, brand, achievements, slides = [], loading = false }) {
  const o = owner || {};
  const name = brand || 'MasterShubhamVerma';
  const orgs = [...new Set(achievements.map((a) => a.org).filter(Boolean))].slice(0, 3);
  const fromAdmin = slides.filter((s) => s.image && s.isActive !== false).map((s) => ({ src: s.image, caption: s.heading || '' }));
  // photos added in Admin win; the built-in portrait is only a fallback after loading finished with none set (never flashed first)
  const photos = fromAdmin.length ? fromAdmin : loading ? [] : [{ src: o.photo || '/brand/portrait.webp', caption: '' }];
  return (
    <section className="sec-dark relative overflow-hidden">
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-antique to-transparent" />
      <div className="container-x pb-14 pt-5 md:pb-20 md:pt-7">
        <div className="text-center">
          <div style={{ '--d': 1 }} className="load-up mx-auto max-w-4xl">
            <GoldFrame>
            <Crown />
            <h1 aria-label="Master Shubham Verma" className="mt-2 font-display uppercase">
              <span aria-hidden="true" className="plate-gold hero-title block pl-[0.2em] text-[clamp(1.9rem,8vw,4.2rem)] leading-none tracking-[0.2em]">Master</span>
              <span aria-hidden="true" className="plate-gold hero-title mt-2 block break-words text-[clamp(1.3rem,6.2vw,3.7rem)] leading-[1.05] tracking-[0.05em]">Shubham Verma</span>
            </h1>
            </GoldFrame>
            <p className="gold-metal hero-bold mt-5 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-sm uppercase tracking-[0.16em] sm:text-base md:text-xl md:tracking-[0.2em]">
              <span>India’s First Shattered Glass Artist</span><span aria-hidden="true" className="hidden sm:inline">·</span><span>Grand Master</span>
            </p>
          </div>
          <p style={{ '--d': 2 }} className="eyebrow hero-bold on-dark load-up mt-4 !text-sm sm:!text-base md:!text-lg">Art · Interiors · Handlooms</p>
        </div>

        <div className="mt-8 grid items-center gap-10 md:mt-10 md:grid-cols-12 md:gap-14">
          <HeroPhotos photos={photos} alt={o.name || 'Master Shubham Verma'} />

          <div className="md:col-span-7">
            <p style={{ '--d': 3 }} className="eyebrow on-dark load-up mb-4">{o.role || HERO_DEFAULT.role}</p>
            <p style={{ '--d': 4 }} className="script load-up text-2xl text-antique sm:text-3xl md:text-4xl">{o.heroQuote || HERO_DEFAULT.quote}</p>
            <p style={{ '--d': 5 }} className="load-up mt-7 max-w-xl whitespace-pre-line text-canvas/85">{trim(o.heroText || HERO_DEFAULT.bio, 620)}</p>
            {orgs.length > 0 && (
              <ul style={{ '--d': 6 }} className="load-up mt-7 flex flex-wrap gap-2" aria-label="Recognition">
                {orgs.map((x) => (
                  <li key={x} className="inline-flex items-center gap-2 border border-antique/50 px-3 py-2 text-[11px] font-extrabold uppercase tracking-[0.14em] text-antique">
                    <Award size={14} aria-hidden="true" />{x}
                  </li>
                ))}
              </ul>
            )}
            <div style={{ '--d': 7 }} className="load-up mt-9 flex flex-wrap gap-3">
              <a href="#recognition" className="btn-gold">View records &amp; work</a>
              <Link to="/contact" className="btn-light">Book a consultation</Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------- 2. Our Services: three boxes ---------- */
const SEGMENTS = [
  { key: 'glass', to: '/shattered-glass-art', title: 'Shattered Glass Art', fallback: '/brand/work-ganesha.webp',
    text: 'Original artworks, wall pieces and sculptures made from shattered glass.' },
  { key: 'interiors', to: '/interiors-decor', title: 'Interiors & Decor', fallback: '/brand/interiors-brand-card.webp', brandLine: 'Shubham Interiors & Decor · Inducing Dreams into Reality',
    text: 'Spaces designed around the way you live and work.' },
  { key: 'handlooms', to: '/handlooms-handicrafts', title: 'Handlooms & Handicrafts', fallback: '/img/handloom.svg',
    text: 'Handwoven textiles and handcrafted objects from skilled artisans.' },
];

export function ServicesTrio({ images = {}, texts = {}, heading }) {
  return (
    <section id="services" className="section bg-canvas">
      <div className="container-x">
        <Heading label="What we do" title={heading?.title || 'Our Services'} script={heading?.script || 'three crafts, one signature'} text={heading?.text ?? 'Choose a craft to see the collection, the work and how to get in touch.'}
          action={<Link to="/our-services" className="btn-outline">All services &amp; products <ArrowRight size={14} /></Link>} />
        <div className="grid gap-6 md:grid-cols-3">
          {SEGMENTS.map((s, n) => (
            <Link key={s.key} to={s.to} style={{ '--i': n }} className="stagger group flex flex-col border border-choc/15 bg-white/40 transition-colors hover:border-gold">
              <div className="relative overflow-hidden bg-sand">
                <img src={images[s.key] || s.fallback} alt="" loading="lazy" className="block h-auto w-full transition-transform duration-700 group-hover:scale-[1.03]" />
                <span className="absolute left-4 top-4 bg-choc px-3 py-1 text-[11px] font-extrabold tracking-[0.2em] text-antique">0{n + 1}</span>
              </div>
              <div className="flex flex-1 flex-col p-6 md:p-7">
                <h3 className="text-2xl">{s.title}</h3>
                {s.brandLine && <p className="mt-2 text-[11px] font-extrabold uppercase tracking-[0.14em] text-terra">{s.brandLine}</p>}
                <p className="mt-3 text-choc/70">{texts[s.key] || s.text}</p>
                <span className="link-line tap mt-auto gap-2 pt-4 text-xs font-extrabold uppercase tracking-[0.16em]">Explore <ArrowRight size={14} /></span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------- 3. The journey ---------- */
export function Journey({ items, photo, heading }) {
  return (
    <section className="section bg-ivory">
      <div className="container-x grid items-start gap-10 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:gap-20">
        <div className="relative mx-auto w-full max-w-sm md:sticky md:top-28 md:max-w-none">
          <div className="parallax img-reveal aspect-[4/5] overflow-hidden"><img src={photo || '/brand/working.webp'} alt="Master Shubham Verma working on a piece of shattered glass" loading="lazy" className="h-full w-full object-cover" /></div>
          <span className="absolute -bottom-3 -left-3 -z-10 h-full w-full border border-gold/70" aria-hidden="true" />
        </div>
        <div>
          <p className="eyebrow reveal-side mb-4">the journey</p>
          <h2 className="title-reveal text-[clamp(2rem,5vw,3.8rem)]">{heading?.title || 'From design studio to shattered glass'}</h2>
          {heading?.text && <p className="reveal mt-5 max-w-xl text-choc/70">{heading.text}</p>}
          <ol className="mt-10 divide-y divide-choc/15 border-y border-choc/15">
            {items.map((it, k) => (
              <li key={`${it.title}${k}`} style={{ '--i': k }} className="stagger flex gap-5 py-6 md:gap-8 md:py-7">
                <span className="pop font-display text-3xl text-terra">{String(k + 1).padStart(2, '0')}</span>
                <div><h3 className="text-xl md:text-2xl">{it.title}</h3>{it.detail && <p className="mt-2 text-choc/70">{it.detail}</p>}</div>
              </li>
            ))}
          </ol>
          <Link to="/about" className="btn-outline mt-8">Read the full story <ArrowRight size={16} /></Link>
        </div>
      </div>
    </section>
  );
}

/* ---------- 4. Records & recognition ---------- */
export function Achievements({ items, heading }) {
  const viewer = useViewer(items);
  return (
    <section id="recognition" className="section sec-dark scroll-mt-20">
      <div className="container-x">
        <Heading dark label="Recognition" title={heading?.title || 'Records & recognition'} script={heading?.script || 'proof, not promises'}
          text={heading?.text ?? 'Certificates and records, shown as they were issued.'} />
        <div className="grid gap-6 md:grid-cols-3">
          {items.map((a, n) => (
            <article key={`${a.title}${n}`} style={{ '--i': n }} className="stagger flex flex-col border border-antique/30 bg-charcoal/40">
              {a.image && <Zoomable item={a} viewer={viewer} className="bg-charcoal"><img src={a.image} alt={a.title || a.org || ''} loading="lazy" className="block h-auto w-full" /></Zoomable>}
              <div className="flex flex-1 flex-col p-6">
                {a.org && <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-antique">{a.org}</p>}
                {a.title && <h3 className="mt-3 font-display text-xl leading-snug">{a.title}</h3>}
                {a.detail && <p className="mt-3 text-sm text-canvas/75">{a.detail}</p>}
                {a.date && <p className="mt-auto pt-4 text-xs tracking-wide text-canvas/55">{a.date}</p>}
                {/^https?:\/\//i.test(a.link || '') && <a href={a.link} target="_blank" rel="noopener noreferrer" className="link-line tap mt-2 gap-2 text-xs font-extrabold uppercase tracking-[0.16em] text-antique">View the listing <ArrowRight size={14} /></a>}
              </div>
            </article>
          ))}
        </div>
      </div>
      {viewer.node}
    </section>
  );
}

/* ---------- Moments: a photo wall ---------- */
export function Moments({ items, heading }) {
  const viewer = useViewer(items);
  return (
    <section className="section sec-dark">
      <div className="container-x">
        <Heading dark label="Moments" title={heading?.title || 'Moments'} script={heading?.script || 'the work, the people, the milestones'} text={heading?.text ?? ''} />
        <div className="columns-2 gap-4 md:columns-3 md:gap-6">
          {items.map((m, n) => (
            <figure key={`${m.title}${n}`} style={{ '--i': n % 3 }} className="stagger group mb-4 break-inside-avoid md:mb-6">
              <div className="border border-antique/30 bg-black/20 p-1.5 transition-colors duration-500 group-hover:border-antique/70">
                <Zoomable item={m} viewer={viewer} className="overflow-hidden bg-charcoal"><img src={m.image} alt={m.title || ''} loading="lazy" className="block h-auto w-full transition-transform duration-[1200ms] ease-out group-hover:scale-[1.04]" /></Zoomable>
              </div>
              {(m.title || m.detail) && <figcaption className="mt-3 text-center text-sm text-canvas/75"><span className="font-semibold text-antique">{m.title}</span>{m.detail ? <span className="block text-canvas/65">{m.detail}</span> : null}</figcaption>}
            </figure>
          ))}
        </div>
      </div>
      {viewer.node}
    </section>
  );
}

/* ---------- 5. Signature works + 6. In the news ---------- */
export function Works({ items, heading }) {
  const viewer = useViewer(items);
  return (
    <section className="section bg-canvas">
      <div className="container-x">
        <Heading label="Portfolio" title={heading?.title || 'Signature works'} script={heading?.script || 'made from broken glass'} text={heading?.text ?? ''}
          action={<Link to="/gallery" className="btn-outline">Open gallery <ArrowRight size={14} /></Link>} />
        <div className="grid gap-x-8 gap-y-12 sm:grid-cols-2">
          {items.map((w, n) => (
            <figure key={`${w.title}${n}`} style={{ '--i': n % 2 }} className={`stagger group`}>
              <div className="border border-gold/50 bg-white/50 p-2 shadow-[0_18px_40px_-24px_rgba(31,2,7,0.55)] md:p-3">
                <Zoomable item={w} viewer={viewer} className="overflow-hidden bg-choc"><img src={w.image} alt={w.title || ''} loading="lazy" className="block h-auto w-full transition-transform duration-[1200ms] ease-out group-hover:scale-[1.03]" /></Zoomable>
              </div>
              <figcaption className="mt-5 text-center">
                <span className="block text-[11px] font-extrabold uppercase tracking-[0.24em] text-gold">{String(n + 1).padStart(2, '0')}</span>
                <p className="mt-1 font-display text-xl md:text-2xl">{w.title}</p>
                {w.detail && <p className="mx-auto mt-1 max-w-xl text-sm text-choc/65">{w.detail}</p>}
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
      {viewer.node}
    </section>
  );
}

export function Press({ items, heading, news = [] }) {
  const viewer = useViewer(items);
  return (
    <section className="section bg-ivory">
      <div className="container-x">
        <Heading label="Press" title={heading?.title || 'In the news'} script={heading?.script || 'as printed'} text={heading?.text ?? 'Newspaper coverage of the work.'} />
        <div className="columns-2 gap-4 md:columns-4">
          {items.map((p, n) => (
            <button type="button" key={`${p.title}${n}`} onClick={() => viewer.open(p)} aria-label={`View larger: ${p.title || 'newspaper clipping'}`} style={{ '--i': n % 4 }} className={cx('stagger group mb-4 block min-h-[44px] w-full cursor-zoom-in break-inside-avoid border border-choc/15 bg-white/50 text-left')}>
              <img src={p.image} alt={p.title || 'Newspaper clipping'} loading="lazy" className="w-full" />
              {(p.title || p.detail) && <span className="block p-3 text-xs text-choc/70">{p.title}</span>}
            </button>
          ))}
        </div>
        <NewsLinks items={news} />
      </div>
      {viewer.node}
    </section>
  );
}

/** Home: latest articles with a link to the full blog page. */
export function Articles({ items, heading }) {
  const list = items.slice(0, 3);
  return (
    <section id="articles" className="section bg-canvas">
      <div className="container-x">
        <Heading label="Blog" title={heading?.title || 'Shubham Verma in the news'} script={heading?.script || 'from the papers'} text={heading?.text ?? 'Newspapers and exam books that mention Shubham Verma and his art.'}
          action={<Link to="/blog" className="btn-outline">Read all articles <ArrowRight size={14} /></Link>} />
        <div className="grid gap-6 md:grid-cols-3">
          {list.map((a, n) => (
            <Link key={`${a.title}${n}`} to={`/blog#article-${n + 1}`} style={{ '--i': n }} className="stagger group flex flex-col border border-choc/15 bg-white/50 transition-colors hover:border-gold">
              {a.image && <span className="block overflow-hidden bg-ivory"><img src={a.image} alt="" loading="lazy" className="block h-auto w-full transition-transform duration-500 group-hover:scale-[1.03]" /></span>}
              <span className="flex flex-1 flex-col gap-2 p-5">
                {a.org && <span className="text-xs font-extrabold text-terra">{a.org}</span>}
                <span className="font-serif text-xl leading-snug text-choc">{a.title}</span>
                <span className="text-sm leading-relaxed text-choc/75">{trim((a.detail || '').split('\n')[0], 120)}</span>
                <span className="mt-auto inline-flex min-h-[44px] items-center gap-1 pt-2 text-sm font-semibold text-choc">Read the full article <ArrowRight size={14} /></span>
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
