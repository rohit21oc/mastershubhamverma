import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { api } from '../services/api';
import { useSettings } from '../context';
import { useFetch, cx } from '../utils';
import { Seo, SectionHead, ProductCard, Img, Skeleton, ErrorState } from '../components/ui';
import { FaqList } from './Misc';
import { OwnerSection, Process, ServiceList, MapEmbed } from '../components/Sections';

const DEFAULT_SLIDE = {
  heading: 'Art That Transforms Spaces',
  description: 'Discover artistic creations, bespoke interiors and timeless handcrafted collections.',
  ctaText: 'Explore Collections', ctaLink: '/shattered-glass-art', cta2Text: 'Get in Touch', cta2Link: '/contact',
};

function Hero({ slides, tagline }) {
  const list = slides.length ? slides : [DEFAULT_SLIDE];
  const [i, setI] = useState(0);
  useEffect(() => {
    if (list.length < 2) return undefined;
    const t = setInterval(() => setI((n) => (n + 1) % list.length), 6500);
    return () => clearInterval(t);
  }, [list.length]);
  const s = list[i % list.length];
  return (
    <section className="relative flex min-h-[88vh] items-center overflow-hidden bg-charcoal text-white" aria-roledescription="carousel">
      <AnimatePresence mode="popLayout">
        <motion.div key={i} className="absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.8 }}>
          <img src={s.image || '/img/hero.svg'} alt="" className="h-full w-full object-cover" fetchPriority={i === 0 ? 'high' : 'auto'} />
          <div className="absolute inset-0 bg-gradient-to-r from-charcoal/85 via-charcoal/50 to-transparent" />
        </motion.div>
      </AnimatePresence>
      <div className="container-x relative py-20">
        <AnimatePresence mode="wait">
          <motion.div key={i} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.45 }} className="max-w-2xl">
            <p className="eyebrow mb-5">{tagline || 'Art. Craft. Living.'}</p>
            <h1 className="text-4xl leading-[1.1] sm:text-5xl md:text-6xl">{s.heading}</h1>
            <p className="mt-5 max-w-xl text-base text-white/85 md:text-lg">{s.description}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              {s.ctaText && <Link to={s.ctaLink || '/'} className="btn-gold">{s.ctaText}</Link>}
              {s.cta2Text && <Link to={s.cta2Link || '/contact'} className="btn-light">{s.cta2Text}</Link>}
            </div>
          </motion.div>
        </AnimatePresence>
        {list.length > 1 && (
          <div className="mt-12 flex items-center gap-3">
            <button onClick={() => setI((i - 1 + list.length) % list.length)} aria-label="Previous slide" className="grid h-11 w-11 place-items-center border border-white/50 hover:bg-white hover:text-charcoal"><ChevronLeft size={20} /></button>
            <button onClick={() => setI((i + 1) % list.length)} aria-label="Next slide" className="grid h-11 w-11 place-items-center border border-white/50 hover:bg-white hover:text-charcoal"><ChevronRight size={20} /></button>
            <div className="ml-3 flex gap-2">{list.map((_, n) => <span key={n} className={cx('h-1 w-8 transition-colors', n === i ? 'bg-gold' : 'bg-white/30')} />)}</div>
          </div>
        )}
      </div>
    </section>
  );
}

// Default image/text; a category's own cover image and description (Admin > Categories) replace them.
const SEGMENTS = [
  { key: 'glass', slug: 'shattered-glass-art', title: 'Shattered Glass Art', text: 'Original artworks shaped from broken glass.', to: '/shattered-glass-art', cta: 'View collection', img: '/img/glass.svg' },
  { key: 'interiors', title: 'Interiors & Decor', text: 'Interior design and decoration for homes and workplaces.', to: '/interiors-decor', cta: 'Explore services', img: '/img/interiors.svg' },
  { key: 'handlooms', slug: 'handlooms-handicrafts', title: 'Handlooms & Handicrafts', text: 'Handcrafted textiles and objects from skilled artisans.', to: '/handlooms-handicrafts', cta: 'View collection', img: '/img/handloom.svg' },
];

const show = (sections, key) => sections?.[key]?.visible !== false;
const head = (sections, key, def) => ({ title: sections?.[key]?.title || def.title, text: sections?.[key]?.description ?? def.text });

export default function Home() {
  const { settings } = useSettings();
  const home = useFetch(() => api.get('/homepage'), []);
  const handlooms = useFetch(() => api.get('/products?category=handlooms-handicrafts&limit=4'), []);
  const gallery = useFetch(() => api.get('/gallery'), []);
  const cats = useFetch(() => api.get('/categories'), []);
  const services = useFetch(() => api.get('/services'), []);
  const catBySlug = Object.fromEntries((cats.data?.items || []).map((c) => [c.slug, c]));
  const faqs = useFetch(() => api.get('/faqs'), []);
  const d = home.data;
  const sec = d?.sections;
  const seo = settings.seo?.home || {};
  const about = settings.about || {};

  return (
    <>
      <Seo title={seo.title} description={seo.description || 'Shattered glass art, interiors & decor, handlooms and handicrafts.'} image={seo.ogImage} path="/" />
      <Hero slides={d?.slides || []} tagline={settings.tagline} />
      {home.error && <ErrorState error={home.error} onRetry={home.reload} />}

      {show(sec, 'segments') && (
        <section className="section">
          <div className="container-x">
            <SectionHead {...head(sec, 'segments', { title: 'Three worlds of craft', text: 'Explore what we create and offer.' })} eyebrow="What we do" />
            <div className="grid gap-6 md:grid-cols-3">
              {SEGMENTS.map((sg, n) => {
                const cat = catBySlug[sg.slug] || {};
                return (
                  <motion.div key={sg.key} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: n * 0.08, duration: 0.4 }}>
                    <Link to={sg.to} className="group relative block aspect-[4/5] overflow-hidden bg-charcoal text-white">
                      <img src={cat.image || sg.img} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
                      <div className="absolute inset-0 bg-gradient-to-t from-charcoal/95 via-charcoal/60 to-charcoal/10" />
                      <div className="absolute inset-x-0 bottom-0 p-6 md:p-7">
                        <span className="font-serif text-2xl text-gold">0{n + 1}</span>
                        <h3 className="mt-1 text-2xl">{sg.title}</h3>
                        <p className="mt-2 text-sm text-white/80">{cat.description || sg.text}</p>
                        <span className="mt-4 inline-flex items-center gap-2 text-sm font-medium group-hover:text-gold">{sg.cta} <ArrowRight size={16} /></span>
                      </div>
                    </Link>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {show(sec, 'featuredProducts') && (d?.featuredProducts?.length > 0 || home.loading) && (
        <section className="section bg-white">
          <div className="container-x">
            <SectionHead {...head(sec, 'featuredProducts', { title: 'Featured pieces', text: '' })} eyebrow="Featured" />
            {home.loading ? <Skeleton className="h-72" /> : (
              <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 lg:grid-cols-4">{d.featuredProducts.map((p) => <ProductCard key={p._id} p={p} />)}</div>
            )}
          </div>
        </section>
      )}

      {show(sec, 'owner') && <OwnerSection owner={settings.owner} brand={settings.brandName || 'MasterShubhamVerma'} />}

      {show(sec, 'process') && <Process {...head(sec, 'process', { title: 'How it works', text: 'From first idea to finished piece in four simple steps.' })} />}

      {show(sec, 'services') && services.data?.items?.length > 0 && (
        <section className="section bg-white">
          <div className="container-x">
            <SectionHead {...head(sec, 'services', { title: 'Interiors & decor services', text: 'Spaces designed around the way you live and work.' })} eyebrow="Interiors" action={<Link to="/interiors-decor" className="btn-outline">All services</Link>} />
            <ServiceList items={services.data.items.slice(0, 6)} />
          </div>
        </section>
      )}

      {show(sec, 'featuredProjects') && d?.featuredProjects?.length > 0 && (
        <section className="section">
          <div className="container-x">
            <SectionHead {...head(sec, 'featuredProjects', { title: 'Interior projects', text: '' })} eyebrow="Interiors" action={<Link to="/projects" className="btn-outline">All projects</Link>} />
            <div className="grid gap-6 md:grid-cols-3">
              {d.featuredProjects.map((p) => (
                <Link key={p._id} to={`/projects/${p.slug}`} className="group block">
                  <div className="overflow-hidden"><Img src={p.images?.[0]?.url} alt={p.title} ratio="aspect-[4/3]" className="transition-transform duration-500 group-hover:scale-105" /></div>
                  <h3 className="mt-4 text-xl">{p.title}</h3>
                  <p className="text-sm text-charcoal/60">{[p.category, p.location].filter(Boolean).join(' · ')}</p>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {show(sec, 'handlooms') && handlooms.data?.items?.length > 0 && (
        <section className="section bg-ivory">
          <div className="container-x">
            <SectionHead {...head(sec, 'handlooms', { title: 'Handlooms & handicrafts', text: '' })} eyebrow="Handcrafted" action={<Link to="/handlooms-handicrafts" className="btn-outline">View all</Link>} />
            <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-4">{handlooms.data.items.map((p) => <ProductCard key={p._id} p={p} />)}</div>
          </div>
        </section>
      )}

      {show(sec, 'about') && about.visible !== false && (about.intro || about.description) && (
        <section className="section">
          <div className="container-x grid items-center gap-10 md:grid-cols-2 md:gap-16">
            {about.image && <Img src={about.image} alt="About us" ratio="aspect-[4/5]" />}
            <div className={about.image ? '' : 'md:col-span-2 max-w-3xl'}>
              <p className="eyebrow mb-3">About us</p>
              <h2 className="text-3xl md:text-4xl">{sec?.about?.title || about.intro || 'Our story'}</h2>
              <p className="mt-5 whitespace-pre-line text-charcoal/80">{about.description}</p>
              <Link to="/about" className="btn-outline mt-8">Read more</Link>
            </div>
          </div>
        </section>
      )}

      {show(sec, 'gallery') && gallery.data?.items?.length > 0 && (
        <section className="section bg-white">
          <div className="container-x">
            <SectionHead {...head(sec, 'gallery', { title: 'From the studio', text: '' })} eyebrow="Gallery" action={<Link to="/gallery" className="btn-outline">Open gallery</Link>} />
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              {gallery.data.items.filter((g) => g.type !== 'video').slice(0, 8).map((g) => <Img key={g._id} src={g.url} alt={g.alt || g.title} />)}
            </div>
          </div>
        </section>
      )}

      {show(sec, 'faq') && faqs.data?.items?.length > 0 && (
        <section className="section">
          <div className="container-x max-w-3xl">
            <SectionHead {...head(sec, 'faq', { title: 'Questions, answered', text: '' })} eyebrow="FAQ" />
            <FaqList items={faqs.data.items.slice(0, 5)} />
            <Link to="/faq" className="btn-outline mt-8">All questions</Link>
          </div>
        </section>
      )}

      {show(sec, 'visit') && (settings.contact?.mapsEmbedUrl || settings.contact?.address || settings.contact?.openingHours) && (
        <section className="section">
          <div className="container-x grid items-stretch gap-8 md:grid-cols-[1fr_1.4fr]">
            <div className="flex flex-col justify-center">
              <p className="eyebrow mb-3">visit us</p>
              <h2 className="text-3xl md:text-4xl">Come see it in person</h2>
              {settings.contact?.address && <p className="mt-5 whitespace-pre-line text-charcoal/80">{settings.contact.address}</p>}
              {settings.contact?.openingHours && <p className="mt-3 whitespace-pre-line text-sm text-charcoal/65">{settings.contact.openingHours}</p>}
              <div className="mt-7 flex flex-wrap gap-3">
                {settings.contact?.mapsUrl && <a href={settings.contact.mapsUrl} target="_blank" rel="noreferrer" className="btn-dark">Get directions</a>}
                <Link to="/contact" className="btn-outline">Contact</Link>
              </div>
            </div>
            <MapEmbed url={settings.contact?.mapsEmbedUrl} className="h-72 md:h-full md:min-h-[340px]" />
          </div>
        </section>
      )}
    </>
  );
}
