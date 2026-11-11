import { Link } from 'react-router-dom';
import { ArrowRight, MessageCircle } from 'lucide-react';
import { api } from '../services/api';
import { useSettings } from '../context';
import { useFetch, cx, money, waLink } from '../utils';
import { Seo, ProductCard, Img, Skeleton, ErrorState } from '../components/ui';
import { Heading, StickyShowcase } from '../components/Editorial';
import { Process, MapEmbed } from '../components/Sections';
import { BrandHero, ServicesTrio, Journey, Achievements, Works, Moments, Press, Articles, listOf } from '../components/Brand';
import { ContactForm } from '../components/EnquiryForms';
import { FaqList } from './Misc';

const show = (sections, key) => sections?.[key]?.visible !== false;
const head = (sections, key, def) => ({
  title: sections?.[key]?.title || def.title,
  text: sections?.[key]?.description ?? def.text,
  script: sections?.[key]?.script || def.script,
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
        <Heading dark={dark} label={label} title={h.title} script={h.script} text={h.text}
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
  const catOf = (slug) => catList.find((x) => x.slug === slug);
  const svc = (services.data?.items || []).slice(0, 8).map((s) => ({
    key: s._id, to: `/services/${s.slug}`, title: s.title, meta: s.shortDescription, image: s.images?.[0]?.url, fallback: '/img/interiors.svg',
  }));
  const pics = (gallery.data?.items || []).filter((g) => g.type !== 'video').slice(0, 7);

  return (
    <div className="page-in">
      <Seo title={seo.title} description={seo.description || 'Shattered glass art, interiors & decor, handlooms and handicrafts.'} image={seo.ogImage} path="/" />
      <BrandHero owner={settings.owner} brand={settings.brandName} achievements={listOf(settings, 'achievements')} slides={d?.slides || []} loading={home.loading} />
      {home.error && <ErrorState error={home.error} onRetry={home.reload} />}

      {/* 4. Records & recognition */}
      {show(sec, 'records') && <Achievements items={listOf(settings, 'achievements')} heading={{ title: sec?.records?.title, text: sec?.records?.description, script: sec?.records?.script }} />}

      {/* 5. Signature works + press */}
      {show(sec, 'works') && <Works items={listOf(settings, 'works')} heading={{ title: sec?.works?.title, text: sec?.works?.description, script: sec?.works?.script }} />}
      {show(sec, 'moments') && <Moments items={listOf(settings, 'moments')} heading={{ title: sec?.moments?.title, text: sec?.moments?.description, script: sec?.moments?.script }} />}
      {show(sec, 'press') && <Press items={listOf(settings, 'press')} heading={{ title: sec?.press?.title, text: sec?.press?.description, script: sec?.press?.script }} />}

      {show(sec, 'articles') && <Articles items={listOf(settings, 'articles')} heading={{ title: sec?.articles?.title, text: sec?.articles?.description, script: sec?.articles?.script }} />}

      {/* Our Services: three boxes (lower on the page) */}
      {show(sec, 'ourServices') && (
        <ServicesTrio heading={{ title: sec?.ourServices?.title, text: sec?.ourServices?.description, script: sec?.ourServices?.script }}
          images={{ glass: catOf('shattered-glass-art')?.image, interiors: svc[0]?.image, handlooms: catOf('handlooms-handicrafts')?.image }}
          texts={{ glass: catOf('shattered-glass-art')?.description, handlooms: catOf('handlooms-handicrafts')?.description }} />
      )}

      {/* The journey */}
      {show(sec, 'owner') && <Journey items={listOf(settings, 'journey')} photo={settings.about?.image} heading={{ title: sec?.owner?.title, text: sec?.owner?.description }} />}

      {/* Shattered Glass Art */}
      {show(sec, 'glass') && (
        <Collection id="glass" label="01 — Products" secKey="glass" sec={sec} segSlug="shattered-glass-art" cats={catList} products={glass.data?.items}
          defaults={{ title: 'Shattered Glass Art', script: 'broken, then reborn', text: 'Original artworks, wall pieces and sculptures made from shattered glass.' }}
          fallbackImg="/img/glass.svg" to="/shattered-glass-art" cta="View collection" />
      )}

      {/* Interiors & Decor */}
      {show(sec, 'services') && (
        <section id="interiors" className="section sec-dark">
          <div className="container-x">
            <Heading dark label="02 — Services" {...head(sec, 'services', { title: 'Interiors & Decor', text: 'Spaces designed around the way you live and work.', script: 'rooms with a point of view' })}
              action={<Link to="/interiors-decor" className="btn-light">All services <ArrowRight size={14} /></Link>} />
            {svc.length ? <StickyShowcase items={svc} dark frameLabel="Services" /> : (
              <p className="border-y border-canvas/20 py-12 text-center text-canvas/70">Our interior services are being added. <Link to="/contact" className="underline">Book a consultation</Link> to talk about your space.</p>
            )}
          </div>
        </section>
      )}

      {/* Handlooms & Handicrafts */}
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


      {/* 7. Our work / gallery */}
      {show(sec, 'gallery') && (
        <section className="section bg-canvas">
          <div className="container-x">
            <Heading label="Our work" {...head(sec, 'gallery', { title: 'From the studio', text: '', script: 'a few moments' })}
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
            <Heading label="The makers" title="Artisans" script={sec?.artisans?.script || 'hands behind every piece'} />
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
            <Heading label="Letters" title="Kind words" script={sec?.testimonials?.script || 'from the people we made for'} />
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
              <Heading dark label="Contact" title="Let’s talk" script={sec?.contact?.script || 'we reply personally'} text="Tell us about the piece or space you have in mind." className="!mb-8" />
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
    </div>
  );
}
