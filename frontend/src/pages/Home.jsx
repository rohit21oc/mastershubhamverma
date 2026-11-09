import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronLeft, ChevronRight, MessageCircle } from 'lucide-react';
import { api } from '../services/api';
import { useSettings } from '../context';
import { useFetch, cx, money, waLink } from '../utils';
import { Seo, ProductCard, Img, Skeleton, ErrorState } from '../components/ui';
import { Heading, StickyShowcase } from '../components/Editorial';
import { OwnerSection, Process, MapEmbed } from '../components/Sections';
import { ContactForm } from '../components/EnquiryForms';
import { FaqList } from './Misc';

const DEFAULT_SLIDE = {
  heading: 'Art That Transforms Spaces',
  description: 'Shattered glass art, thoughtful interiors and handcrafted handlooms, made with care.',
  ctaText: 'Explore the collection', ctaLink: '/shattered-glass-art', cta2Text: 'Book a consultation', cta2Link: '/contact',
};

/* ---------- 1. Opening / artistic hero (slides come from Admin > Homepage) ---------- */
function Hero({ slides, tagline }) {
  const list = slides.length ? slides : [DEFAULT_SLIDE];
  const [i, setI] = useState(0);
  useEffect(() => {
    if (list.length < 2) return undefined;
    const t = setInterval(() => setI((n) => (n + 1) % list.length), 7000);
    return () => clearInterval(t);
  }, [list.length]);
  const s = list[i % list.length];
  const go = (d) => setI((i + d + list.length) % list.length);
  // Arrows sit on the left and right sides: at the section edges on desktop, over the image edges on phones.
  const arrow = (d, side, cls) => (
    <button key={`${d}${cls}`} onClick={() => go(d)} aria-label={d < 0 ? 'Previous slide' : 'Next slide'}
      className={`absolute top-1/2 z-20 grid h-11 w-11 -translate-y-1/2 place-items-center border border-canvas/50 bg-choc/50 text-canvas backdrop-blur-sm transition-colors hover:bg-canvas hover:text-choc ${side} ${cls}`}>
      {d < 0 ? <ChevronLeft size={20} /> : <ChevronRight size={20} />}
    </button>
  );
  return (
    <section className="sec-dark relative overflow-hidden" aria-roledescription="carousel">
      {list.length > 1 && <>{arrow(-1, 'left-3', 'hidden md:grid')}{arrow(1, 'right-3', 'hidden md:grid')}</>}
      <div className="container-x grid min-h-[min(92vh,860px)] items-center gap-10 py-14 md:grid-cols-12 md:gap-6 md:py-20">
        <div className="hero-exit relative z-10 md:col-span-7">
          <p style={{ '--d': 1 }} className="eyebrow on-dark load-up mb-6">{tagline || 'Art. Craft. Living.'}</p>
          <h1 key={`h${i}`} style={{ '--d': 2 }} className="load-up text-[clamp(2.2rem,5.4vw,5.2rem)] leading-[0.98]">{s.heading}</h1>
          <p style={{ '--d': 4 }} className="script load-up mt-5 text-2xl text-antique sm:text-3xl md:text-4xl md:-rotate-1">made by hand, with care</p>
          <p style={{ '--d': 5 }} className="load-up mt-8 max-w-lg text-canvas/80">{s.description}</p>
          <div style={{ '--d': 6 }} className="load-up mt-9 flex flex-wrap gap-3">
            {s.ctaText && <Link to={s.ctaLink || '/'} className="btn-gold">{s.ctaText}</Link>}
            {s.cta2Text && <Link to={s.cta2Link || '/contact'} className="btn-light">{s.cta2Text}</Link>}
          </div>
          {list.length > 1 && (
            <p className="mt-12 text-xs tracking-widest text-canvas/60">{String(i + 1).padStart(2, '0')} / {String(list.length).padStart(2, '0')}</p>
          )}
        </div>
        <div className="relative md:col-span-5">
          <div className="parallax load-clip aspect-[4/5] w-full max-w-md md:max-w-none">
            <img key={`i${i}`} src={s.image || '/img/hero.svg'} alt="" fetchPriority="high" className="h-full w-full object-cover" />
          </div>
          {list.length > 1 && <>{arrow(-1, 'left-2', 'md:hidden')}{arrow(1, 'right-2', 'md:hidden')}</>}
          <span aria-hidden="true" style={{ '--d': 7 }} className="load-up absolute -bottom-4 -left-4 hidden h-2/3 w-2/3 border border-antique/60 md:block" />
        </div>
      </div>
    </section>
  );
}

const show = (sections, key) => sections?.[key]?.visible !== false;
const head = (sections, key, def) => ({
  title: sections?.[key]?.title || def.title,
  text: sections?.[key]?.description ?? def.text,
});
const priceOf = (p) => (p.showPrice && p.price != null ? money(p.price) : 'Price on request');

/** Product or sub-collection showcase for one segment (glass / handlooms). */
function Collection({ id, dark, label, defaults, sec, secKey, segSlug, cats, products, fallbackImg, to, cta }) {
  const seg = cats.find((c) => c.slug === segSlug);
  const kids = cats.filter((c) => c.parent && seg && String(c.parent) === String(seg._id));
  const h = head(sec, secKey, defaults);
  const fromProducts = (products || []).slice(0, 7).map((p) => ({
    key: p._id, to: `/products/${p.slug}`, title: p.name, meta: p.shortDescription || p.category?.name, price: priceOf(p),
    image: p.images?.[0]?.url, fallback: fallbackImg,
  }));
  const fromKids = kids.map((c) => ({ key: c._id, to: `/collections/${c.slug}`, title: c.name, meta: c.description, image: c.image, fallback: fallbackImg }));
  const items = fromProducts.length ? fromProducts : fromKids;
  return (
    <section id={id} className={cx('section', dark ? 'sec-dark' : 'bg-canvas')}>
      <div className="container-x">
        <Heading dark={dark} label={label} title={h.title} script={defaults.script} text={h.text}
          action={<Link to={to} className={dark ? 'btn-light' : 'btn-outline'}>{cta} <ArrowRight size={14} /></Link>} />
        {items.length ? (
          <StickyShowcase items={items} dark={dark} frameLabel={fromProducts.length ? 'Selected works' : 'Collections'} />
        ) : (
          <p className={cx('border-y py-12 text-center', dark ? 'border-canvas/20 text-canvas/70' : 'border-choc/20 text-choc/70')}>
            This collection is being prepared. Please check back soon, or <Link to="/contact" className="underline">tell us what you are looking for</Link>.
          </p>
        )}
        {fromProducts.length > 0 && kids.length > 0 && (
          <div className="mt-8 flex flex-wrap gap-2">
            {kids.map((c) => <Link key={c._id} to={`/collections/${c.slug}`} className={cx('inline-flex min-h-[44px] items-center border px-4 text-xs font-extrabold uppercase tracking-[0.16em] transition-colors', dark ? 'border-canvas/30 hover:bg-canvas hover:text-choc' : 'border-choc/30 hover:bg-choc hover:text-canvas')}>{c.name}</Link>)}
          </div>
        )}
      </div>
    </section>
  );
}

export default function Home() {
  const { settings } = useSettings();
  const home = useFetch(() => api.get('/homepage'), []);
  const cats = useFetch(() => api.get('/categories'), []);
  const glass = useFetch(() => api.get('/products?category=shattered-glass-art&limit=7'), []);
  const looms = useFetch(() => api.get('/products?category=handlooms-handicrafts&limit=7'), []);
  const services = useFetch(() => api.get('/services'), []);
  const gallery = useFetch(() => api.get('/gallery'), []);
  const artisans = useFetch(() => api.get('/artisans'), []);
  const letters = useFetch(() => api.get('/testimonials'), []);
  const faqs = useFetch(() => api.get('/faqs'), []);
  const d = home.data;
  const sec = d?.sections;
  const seo = settings.seo?.home || {};
  const c = settings.contact || {};
  const wa = waLink(c.whatsapp, 'Hello, I would like to discuss a custom order.');
  const catList = cats.data?.items || [];
  const svc = (services.data?.items || []).slice(0, 8).map((s) => ({
    key: s._id, to: `/services/${s.slug}`, title: s.title, meta: s.shortDescription, image: s.images?.[0]?.url, fallback: '/img/interiors.svg',
  }));
  const pics = (gallery.data?.items || []).filter((g) => g.type !== 'video').slice(0, 7);

  return (
    <>
      <Seo title={seo.title} description={seo.description || 'Shattered glass art, interiors & decor, handlooms and handicrafts.'} image={seo.ogImage} path="/" />
      <Hero slides={d?.slides || []} tagline={settings.tagline} />
      {home.error && <ErrorState error={home.error} onRetry={home.reload} />}

      {/* 2. Shattered Glass Art */}
      {show(sec, 'glass') && (
        <Collection id="glass" label="01 — Products" secKey="glass" sec={sec} segSlug="shattered-glass-art" cats={catList} products={glass.data?.items}
          defaults={{ title: 'Shattered Glass Art', script: 'broken, then reborn', text: 'Original artworks, wall pieces and sculptures made from shattered glass.' }}
          fallbackImg="/img/glass.svg" to="/shattered-glass-art" cta="View collection" />
      )}

      {/* 3. Interiors & Decor */}
      {show(sec, 'services') && (
        <section id="interiors" className="section sec-dark">
          <div className="container-x">
            <Heading dark label="02 — Services" {...head(sec, 'services', { title: 'Interiors & Decor', text: 'Spaces designed around the way you live and work.' })} script="rooms with a point of view"
              action={<Link to="/interiors-decor" className="btn-light">All services <ArrowRight size={14} /></Link>} />
            {svc.length ? <StickyShowcase items={svc} dark frameLabel="Services" /> : (
              <p className="border-y border-canvas/20 py-12 text-center text-canvas/70">Our interior services are being added. <Link to="/contact" className="underline">Book a consultation</Link> to talk about your space.</p>
            )}
          </div>
        </section>
      )}

      {/* 4. Handlooms & Handicrafts */}
      {show(sec, 'handlooms') && (
        <Collection id="handlooms" label="03 — Products" secKey="handlooms" sec={sec} segSlug="handlooms-handicrafts" cats={catList} products={looms.data?.items}
          defaults={{ title: 'Handlooms & Handicrafts', script: 'woven slowly, by hand', text: 'Handwoven textiles and handcrafted objects from skilled artisans.' }}
          fallbackImg="/img/handloom.svg" to="/handlooms-handicrafts" cta="View collection" />
      )}

      {/* 5. Featured collections */}
      {show(sec, 'featuredProducts') && (home.loading || d?.featuredProducts?.length > 0) && (
        <section className="section bg-ivory">
          <div className="container-x">
            <Heading label="Featured" {...head(sec, 'featuredProducts', { title: 'Featured pieces', text: '' })} />
            {home.loading ? <Skeleton className="h-72" /> : (
              <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 lg:grid-cols-4">{d.featuredProducts.map((p, n) => <div key={p._id} style={{ '--i': n % 4 }} className="stagger"><ProductCard p={p} /></div>)}</div>
            )}
          </div>
        </section>
      )}

      {/* 6. Our story / craftsmanship */}
      {show(sec, 'owner') && <OwnerSection owner={settings.owner} brand={settings.brandName || 'MasterShubhamVerma'} about={settings.about} />}

      {/* 7. Our work / gallery */}
      {show(sec, 'gallery') && (
        <section className="section bg-canvas">
          <div className="container-x">
            <Heading label="Our work" {...head(sec, 'gallery', { title: 'From the studio', text: '' })} script="a few moments"
              action={<Link to="/gallery" className="btn-outline">Open gallery <ArrowRight size={14} /></Link>} />
            <div className="grid grid-cols-2 gap-3 md:grid-cols-12 md:gap-4">
              {(pics.length ? pics.map((g) => ({ k: g._id, src: g.url, alt: g.alt || g.title })) : [
                { k: 'a', src: '/img/glass.svg' }, { k: 'b', src: '/img/interiors.svg' }, { k: 'c', src: '/img/handloom.svg' }, { k: 'd', src: '/img/hero.svg' },
              ]).map((g, n) => (
                <div key={g.k} style={{ '--i': n % 4 }} className={cx('parallax img-reveal overflow-hidden bg-sand', n === 0 ? 'col-span-2 aspect-[4/3] md:col-span-7 md:row-span-2 md:aspect-auto md:min-h-[460px]' : n % 3 === 1 ? 'aspect-square md:col-span-5' : 'aspect-[4/5] md:col-span-4 md:aspect-square')}>
                  <img src={g.src} alt={g.alt || ''} loading="lazy" className="h-full w-full object-cover" />
                </div>
              ))}
            </div>
            {show(sec, 'featuredProjects') && d?.featuredProjects?.length > 0 && (
              <div className="mt-16 grid gap-8 md:grid-cols-3">
                {d.featuredProjects.map((p) => (
                  <Link key={p._id} to={`/projects/${p.slug}`} className="group block">
                    <div className="overflow-hidden"><Img src={p.images?.[0]?.url} alt={p.title} ratio="aspect-[4/3]" className="transition-transform duration-700 group-hover:scale-105" /></div>
                    <h3 className="mt-4 text-xl">{p.title}</h3>
                    <p className="text-sm text-choc/60">{[p.category, p.location].filter(Boolean).join(' · ')}</p>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* 8. Artisans & creative process */}
      {show(sec, 'artisans') && artisans.data?.items?.length > 0 && (
        <section className="section bg-sand">
          <div className="container-x">
            <Heading label="The makers" title="Artisans" script="hands behind every piece" />
            <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
              {artisans.data.items.map((a) => (
                <article key={a._id} className="reveal">
                  <div className="overflow-hidden bg-ivory"><Img src={a.photo} alt={a.name} ratio="aspect-[4/5]" /></div>
                  <h3 className="mt-4 text-xl">{a.name}</h3>
                  <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-terra">{[a.craft, a.origin].filter(Boolean).join(' · ')}</p>
                  {a.bio && <p className="mt-2 line-clamp-4 text-sm text-choc/75">{a.bio}</p>}
                </article>
              ))}
            </div>
          </div>
        </section>
      )}
      {show(sec, 'process') && <Process {...head(sec, 'process', { title: 'Creative process', text: 'From first idea to finished piece in four simple steps.' })} />}

      {/* 9. Custom orders & consultation */}
      {show(sec, 'custom') && (
        <section className="section bg-terra text-white">
          <div className="container-x grid items-center gap-8 md:grid-cols-[1.3fr_1fr] md:gap-16">
            <div>
              <p className="eyebrow !text-white/80 mb-4">Custom orders</p>
              <h2 className="title-reveal text-[clamp(2rem,5vw,4rem)] !text-white">{sec?.custom?.title || 'Commission something made for you'}</h2>
              <p className="script reveal-side mt-3 text-2xl text-white/90 md:text-3xl">one piece, one space, one story</p>
            </div>
            <div className="reveal-right">
              <p className="text-white/90">{sec?.custom?.description || 'A custom glass artwork, a handloom piece, or a plan for your interiors. Tell us your idea, size and budget and we will come back with a clear proposal.'}</p>
              <div className="mt-7 flex flex-wrap gap-3">
                <a href="#contact" className="btn bg-choc text-white hover:bg-white hover:text-choc">Book a consultation</a>
                {wa && <a href={wa} target="_blank" rel="noreferrer" className="btn border border-white/70 text-white hover:bg-white hover:text-choc"><MessageCircle size={16} /> WhatsApp</a>}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 10. Letters / testimonials: only real words added in the admin */}
      {show(sec, 'testimonials') && letters.data?.items?.length > 0 && (
        <section className="section bg-canvas">
          <div className="container-x">
            <Heading label="Letters" title="Kind words" script="from the people we made for" />
            <div className="grid gap-8 md:grid-cols-3">
              {letters.data.items.slice(0, 6).map((t) => (
                <figure key={t._id} className="reveal border-t border-choc/20 pt-6">
                  <blockquote className="font-display text-lg leading-relaxed">“{t.text}”</blockquote>
                  <figcaption className="mt-4 text-xs font-extrabold uppercase tracking-[0.16em] text-terra">{t.name}{t.location ? `, ${t.location}` : ''}</figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 11. FAQ */}
      {show(sec, 'faq') && faqs.data?.items?.length > 0 && (
        <section className="section bg-ivory">
          <div className="container-x grid gap-10 md:grid-cols-[1fr_1.6fr] md:gap-20">
            <Heading label="FAQ" {...head(sec, 'faq', { title: 'Questions, answered', text: '' })} className="!mb-0" />
            <div><FaqList items={faqs.data.items.slice(0, 6)} /><Link to="/faq" className="btn-outline mt-8">All questions</Link></div>
          </div>
        </section>
      )}

      {/* 12. Contact / enquiry form */}
      {show(sec, 'contact') && (
        <section id="contact" className="section sec-dark scroll-mt-24">
          <div className="container-x grid gap-10 md:grid-cols-[1fr_1.1fr] md:gap-16">
            <div>
              <Heading dark label="Contact" title="Let’s talk" script="we reply personally" text="Tell us about the piece or space you have in mind." className="!mb-8" />
              {c.address && <p className="whitespace-pre-line text-canvas/85">{c.address}</p>}
              {c.openingHours && <p className="mt-3 whitespace-pre-line text-sm text-canvas/65">{c.openingHours}</p>}
              {(c.phones?.[0] || c.email) && <p className="mt-3 text-sm text-canvas/85">{[c.phones?.[0], c.email].filter(Boolean).join('  ·  ')}</p>}
              {!c.address && !c.phones?.length && !c.email && <p className="text-sm text-canvas/60">Contact details will appear here once added in the admin panel.</p>}
              <MapEmbed url={c.mapsEmbedUrl} openUrl={c.mapsUrl} className="mt-8 h-56" />
              {c.mapsUrl && <a href={c.mapsUrl} target="_blank" rel="noreferrer" className="btn-light mt-4">Get directions</a>}
            </div>
            <div className="bg-canvas p-6 text-choc sm:p-10"><ContactForm /></div>
          </div>
        </section>
      )}
    </>
  );
}
