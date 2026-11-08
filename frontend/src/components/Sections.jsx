import { Link } from 'react-router-dom';
import { MapPin, Clock, Phone, Quote, ArrowRight } from 'lucide-react';
import { Img } from './ui';

/** Google Maps iframe, only for a real Google Maps embed URL. */
export function MapEmbed({ url, className = 'h-80' }) {
  if (!url?.startsWith('https://www.google.com/maps/embed')) return null;
  return <iframe title="Map" src={url} loading="lazy" className={`w-full border-0 ${className}`} referrerPolicy="no-referrer-when-downgrade" />;
}

/** Thin bar above the header: address + opening hours + phone, all from Admin > Contact information. */
export function InfoBar({ contact }) {
  const c = contact || {};
  const hours = c.openingHours?.split('\n')[0];
  const address = c.address?.split('\n')[0];
  if (!address && !hours && !c.phones?.length) return null;
  return (
    <div className="hidden bg-charcoal text-xs text-white/80 md:block">
      <div className="container-x flex h-9 items-center justify-between gap-6">
        <div className="flex items-center gap-6">
          {address && <span className="flex items-center gap-2"><MapPin size={13} className="text-gold" />{address}</span>}
          {hours && <span className="flex items-center gap-2"><Clock size={13} className="text-gold" />{hours}</span>}
        </div>
        {c.phones?.[0] && <a href={`tel:${c.phones[0]}`} className="flex items-center gap-2 hover:text-gold"><Phone size={13} className="text-gold" />{c.phones[0]}</a>}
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

/** "Meet the maker" profile card. */
export function OwnerSection({ owner, brand, cta = true }) {
  const o = owner || {};
  if (o.visible === false) return null;
  const name = o.name || brand;
  return (
    <section className="section bg-ivory">
      <div className="container-x grid items-center gap-10 md:grid-cols-[minmax(0,420px)_1fr] md:gap-16">
        <div className="relative mx-auto w-full max-w-sm md:max-w-none">
          <Img src={o.photo || '/img/owner.svg'} alt={name} ratio="aspect-[4/5]" />
          <span className="absolute -bottom-3 -right-3 -z-10 h-full w-full border border-gold/60" aria-hidden="true" />
        </div>
        <div>
          <p className="eyebrow mb-3">meet the maker</p>
          <h2 className="text-3xl md:text-5xl">{name}</h2>
          <p className="mt-2 text-sm uppercase tracking-[0.18em] text-charcoal/60">{o.role || OWNER_DEFAULT.role}</p>
          <p className="mt-6 flex gap-3 font-serif text-xl italic text-charcoal/85 md:text-2xl">
            <Quote size={22} className="mt-1 shrink-0 text-gold" aria-hidden="true" />{o.quote || OWNER_DEFAULT.quote}
          </p>
          <p className="mt-6 max-w-xl whitespace-pre-line text-charcoal/75">{o.bio || OWNER_DEFAULT.bio}</p>
          {cta && <Link to="/about" className="btn-outline mt-8">Read our story <ArrowRight size={16} /></Link>}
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
    <section className="section">
      <div className="container-x grid gap-12 md:grid-cols-[1fr_1.4fr] md:gap-20">
        <div className="md:sticky md:top-28 md:self-start">
          <p className="eyebrow mb-3">our process</p>
          <h2 className="text-3xl md:text-5xl">{title}</h2>
          <p className="mt-4 max-w-sm text-charcoal/70">{text}</p>
          <Link to="/contact" className="btn-dark mt-8">Start an enquiry</Link>
        </div>
        <ol className="divide-y divide-charcoal/15 border-y border-charcoal/15">
          {STEPS.map(([n, t, d]) => (
            <li key={n} className="flex gap-6 py-7 md:gap-10 md:py-9">
              <span className="font-serif text-3xl text-gold md:text-4xl">{n}</span>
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
