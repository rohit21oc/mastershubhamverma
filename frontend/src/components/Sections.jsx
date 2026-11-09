import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useConsent } from '../context';
import { MapPin, Clock, Phone, ArrowRight } from 'lucide-react';
import { Img } from './ui';

/** Google Maps iframe, only for a real Google Maps embed URL. Google can set cookies, so it loads after the visitor agrees. */
export function MapEmbed({ url, openUrl, className = 'h-80' }) {
  const { choice } = useConsent();
  const [clicked, setClicked] = useState(false);
  if (!url?.startsWith('https://www.google.com/maps/embed')) return null;
  if (choice === 'all' || clicked) return <iframe title="Map" src={url} loading="lazy" className={`w-full border-0 ${className}`} referrerPolicy="no-referrer-when-downgrade" />;
  return (
    <div className={`grid w-full place-items-center bg-sand/60 p-6 text-center ${className}`}>
      <div className="max-w-sm">
        <MapPin className="mx-auto text-terra" size={28} />
        <p className="mt-3 text-sm text-choc/75">The map is provided by Google, which may set cookies. It loads only if you allow it.</p>
        <div className="mt-4 flex flex-wrap justify-center gap-3">
          <button type="button" onClick={() => setClicked(true)} className="btn-dark !min-h-[44px]">Load map</button>
          {openUrl && <a href={openUrl} target="_blank" rel="noopener noreferrer" className="link-line tap text-xs font-extrabold uppercase tracking-[0.16em]">Open in Google Maps</a>}
        </div>
      </div>
    </div>
  );
}

/** Thin bar above the header: address + opening hours + phone, all from Admin > Contact information. */
export function InfoBar({ contact }) {
  const c = contact || {};
  const hours = c.openingHours?.split('\n')[0];
  const address = c.address?.split('\n')[0];
  if (!address && !hours && !c.phones?.length) return null;
  return (
    <div className="hidden bg-charcoal text-xs text-white/80 md:block">
      <div className="container-x flex h-11 items-center justify-between gap-6">
        <div className="flex items-center gap-6">
          {address && <span className="flex items-center gap-2"><MapPin size={13} className="text-gold" />{address}</span>}
          {hours && <span className="flex items-center gap-2"><Clock size={13} className="text-gold" />{hours}</span>}
        </div>
        {c.phones?.[0] && <a href={`tel:${c.phones[0]}`} className="tap gap-2 hover:text-gold"><Phone size={13} className="text-gold" />{c.phones[0]}</a>}
      </div>
    </div>
  );
}

// Starter text. The owner replaces it in Admin > About us & owner.
export const OWNER_DEFAULT = {
  role: 'Founder & Artist',
  quote: 'Every broken piece can become something beautiful.',
  bio: 'Working with shattered glass, handwoven textiles and thoughtfully designed interiors, our studio turns raw materials into pieces and spaces that feel personal. Every work is made, finished and checked by hand.',
};

/** Our story / meet the maker. Owner profile + brand story, both editable in Admin > About us & owner. */
export function OwnerSection({ owner, brand, about, cta = true, dark = true }) {
  const o = owner || {};
  if (o.visible === false) return null;
  const name = o.name || brand;
  const story = about?.story || about?.description;
  return (
    <section className={dark ? 'section sec-dark' : 'section bg-ivory'}>
      <div className="container-x grid items-center gap-10 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:gap-20">
        <div className="relative mx-auto w-full max-w-sm md:max-w-none">
          <div className="parallax img-reveal aspect-[4/5]"><img src={o.photo || '/img/owner.svg'} alt={name} loading="lazy" className="h-full w-full object-cover" /></div>
          <span className="absolute -bottom-3 -right-3 -z-10 h-full w-full border border-antique/70" aria-hidden="true" />
        </div>
        <div>
          <p className={`eyebrow reveal-side mb-4 ${dark ? 'on-dark' : ''}`}>our story</p>
          <h2 className="title-reveal text-[clamp(2rem,5vw,4rem)]">{about?.intro || name}</h2>
          <p className={`mt-3 text-xs font-extrabold uppercase tracking-[0.2em] ${dark ? 'text-canvas/60' : 'text-choc/60'}`}>{name} · {o.role || OWNER_DEFAULT.role}</p>
          <p className={`script reveal-side mt-6 flex gap-3 text-2xl md:text-3xl ${dark ? 'text-antique' : 'text-terra'}`}>{o.quote || OWNER_DEFAULT.quote}</p>
          <p className={`reveal mt-6 max-w-xl whitespace-pre-line ${dark ? 'text-canvas/80' : 'text-choc/75'}`}>{o.bio || OWNER_DEFAULT.bio}</p>
          {story && <p className={`mt-4 max-w-xl whitespace-pre-line line-clamp-6 ${dark ? 'text-canvas/70' : 'text-choc/65'}`}>{story}</p>}
          {o.recognition?.title && (
            <aside className={`reveal mt-8 max-w-xl border-l-2 pl-5 ${dark ? 'border-antique' : 'border-terra'}`} aria-label="Recognition">
              <p className={`text-[11px] font-extrabold uppercase tracking-[0.2em] ${dark ? 'text-antique' : 'text-terra'}`}>Recognition{o.recognition.date ? ` · ${o.recognition.date}` : ''}</p>
              <p className="mt-2 font-display text-lg leading-snug">{o.recognition.title}</p>
              {o.recognition.detail && <p className={`mt-2 text-sm ${dark ? 'text-canvas/70' : 'text-choc/70'}`}>{o.recognition.detail}</p>}
              {/^https?:\/\//i.test(o.recognition.link || '') && (
                <a href={o.recognition.link} target="_blank" rel="noopener noreferrer" className="link-line tap mt-3 gap-2 text-xs font-extrabold uppercase tracking-[0.16em]">{o.recognition.linkText || 'Read more'} <ArrowRight size={14} /></a>
              )}
            </aside>
          )}
          {cta && <Link to="/our-story" className={`${dark ? 'btn-light' : 'btn-outline'} mt-8`}>Read our story <ArrowRight size={16} /></Link>}
        </div>
      </div>
    </section>
  );
}

const STEPS = [
  ['01', 'Tell us', 'Share the piece, product or space you have in mind: size, mood, budget.'],
  ['02', 'We design', 'We suggest materials, colours and a clear plan, with samples where needed.'],
  ['03', 'We create', 'Your piece or space is made and finished by hand, with updates along the way.'],
  ['04', 'Delivered', 'Careful packing, delivery and installation, so it arrives ready to enjoy.'],
];

/** How we work: numbered timeline in the editorial style. */
export function Process({ title = 'How it works', text = 'From first idea to finished piece in four simple steps.' }) {
  return (
    <section className="section bg-canvas">
      <div className="container-x grid gap-12 md:grid-cols-[1fr_1.4fr] md:gap-20">
        <div className="md:sticky md:top-28 md:self-start">
          <p className="eyebrow mb-4">the process</p>
          <h2 className="title-reveal text-[clamp(2rem,5vw,4rem)]">{title}</h2>
          <p className="script reveal-side mt-3 text-2xl text-terra md:text-3xl">step by step</p>
          <p className="mt-4 max-w-sm text-charcoal/70">{text}</p>
          <Link to="/contact" className="btn-dark mt-8">Start an enquiry</Link>
        </div>
        <ol className="divide-y divide-charcoal/15 border-y border-charcoal/15">
          {STEPS.map(([n, t, d], k) => (
            <li key={n} style={{ '--i': k }} className="stagger flex gap-6 py-7 md:gap-10 md:py-9">
              <span className="pop font-display text-3xl text-terra md:text-4xl">{n}</span>
              <div><h3 className="text-xl md:text-2xl">{t}</h3><p className="mt-2 text-charcoal/70">{d}</p></div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/** Interior services as a numbered list with thumbnails (data from Admin > Services). */
export function ServiceList({ items }) {
  if (!items?.length) return null;
  return (
    <ul className="divide-y divide-charcoal/15 border-y border-charcoal/15">
      {items.map((s, i) => (
        <li key={s._id}>
          <Link to={`/services/${s.slug}`} className="group grid grid-cols-[auto_1fr] items-center gap-4 py-5 sm:grid-cols-[auto_88px_1fr_auto] sm:gap-6 md:py-6">
            <span className="font-serif text-2xl text-gold">{String(i + 1).padStart(2, '0')}</span>
            <Img src={s.images?.[0]?.url || '/img/interiors.svg'} alt="" ratio="aspect-square" className="hidden sm:block" />
            <div>
              <h3 className="text-xl transition-colors group-hover:text-gold md:text-2xl">{s.title}</h3>
              {s.shortDescription && <p className="mt-1 line-clamp-2 text-sm text-charcoal/65">{s.shortDescription}</p>}
            </div>
            <ArrowRight className="hidden text-charcoal/40 transition-all group-hover:translate-x-1 group-hover:text-gold sm:block" size={20} />
          </Link>
        </li>
      ))}
    </ul>
  );
}
