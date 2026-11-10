import { useState } from 'react';
import { Plus, Minus, Phone, Mail, MapPin, MessageCircle, Clock, Play } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { api } from '../services/api';
import { useFetch, cx, waLink } from '../utils';
import { useSettings } from '../context';
import { Seo, PageHero, Img, Empty, ErrorState, Skeleton, Lightbox, SectionHead } from '../components/ui';
import { ContactForm } from '../components/EnquiryForms';
import { MapEmbed, OwnerSection } from '../components/Sections';
import TranslateToggle from '../components/Translate';
import { STORY_TITLE, STORY_INTRO, STORY_CHAPTERS } from '../components/story';
import { RichView, hasText } from '../components/RichText';

/* ---------- About ---------- */
export function About() {
  const { settings } = useSettings();
  const a = settings.about || {};
  const seo = settings.seo?.pages?.about || {};
  const rich = hasText(a.storyHtml);               // story formatted in the admin editor comes first
  const written = !rich && !!(a.description || a.story);   // the owner's own text from Admin replaces the starter story
  const blocks = [['Our story', a.story], ['Vision', a.vision], ['Mission', a.mission]].filter(([, t]) => t);
  return (
    <>
      <Seo title={seo.title || (written ? 'About Us' : STORY_TITLE)} description={seo.description || a.intro || STORY_INTRO} image={a.image || '/brand/working.webp'} path="/our-story" />
      <PageHero eyebrow="Our story" title={rich || written ? (a.intro || (rich ? STORY_TITLE : 'Our story')) : STORY_TITLE} />
      <section className="section">
        <div className="container-x">
          <TranslateToggle className="mb-8" />
          <div className="grid gap-12 md:grid-cols-2">
            <Img src={a.image || '/brand/working.webp'} alt="Master Shubham Verma at work" ratio="aspect-[4/5]" />
            {rich ? <RichView html={a.storyHtml} className="text-charcoal/85" /> : written ? (
              <div>
                {a.description && <p className="whitespace-pre-line text-lg text-charcoal/80">{a.description}</p>}
                {blocks.map(([t, v]) => <div key={t} className="mt-10"><h2 className="text-2xl">{t}</h2><p className="mt-3 whitespace-pre-line text-charcoal/80">{v}</p></div>)}
              </div>
            ) : (
              <div lang="hi">
                <p className="text-xl leading-[1.9] text-charcoal/85">{STORY_INTRO}</p>
                {STORY_CHAPTERS.map((c, i) => (
                  <div key={c.title} className="mt-10">
                    <h2 className="font-serif text-2xl leading-snug text-choc"><span className="mr-2 text-terra">{i + 1}.</span>{c.title}</h2>
                    {c.body.map((p, k) => <p key={k} className="mt-3 text-lg leading-[1.9] text-charcoal/80">{p}</p>)}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>
      <OwnerSection owner={settings.owner} brand={settings.brandName || 'MasterShubhamVerma'} cta={false} />
    </>
  );
}

/* ---------- FAQ ---------- */
export function FaqList({ items }) {
  const [open, setOpen] = useState(null);
  return (
    <div className="divide-y divide-charcoal/15 border-y border-charcoal/15">
      {items.map((f) => {
        const o = open === f._id;
        return (
          <div key={f._id}>
            <h3>
              <button className="flex min-h-[56px] w-full items-center justify-between gap-4 py-4 text-left font-serif text-lg" aria-expanded={o} onClick={() => setOpen(o ? null : f._id)}>
                {f.question}{o ? <Minus size={18} className="shrink-0 text-gold" /> : <Plus size={18} className="shrink-0 text-gold" />}
              </button>
            </h3>
            <AnimatePresence initial={false}>
              {o && (
                <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.25 }} className="overflow-hidden">
                  <p className="whitespace-pre-line pb-5 text-charcoal/75">{f.answer}</p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
}

export function Faq() {
  const { data, loading, error, reload } = useFetch(() => api.get('/faqs'), []);
  return (
    <>
      <Seo title="FAQ" description="Frequently asked questions." path="/faq" />
      <PageHero eyebrow="Help" title="Frequently asked questions" />
      <section className="section"><div className="container-x max-w-3xl">
        {loading ? <Skeleton className="h-48" /> : error ? <ErrorState error={error} onRetry={reload} /> : !data.items.length ? <Empty title="No questions yet" text="Contact us and we will be glad to help." /> : <FaqList items={data.items} />}
      </div></section>
    </>
  );
}

/* ---------- Gallery ---------- */
const CATS = ['All', 'Shattered Glass Art', 'Interiors', 'Handlooms', 'Handicrafts', 'General'];

export function Gallery() {
  const [cat, setCat] = useState('All');
  const [light, setLight] = useState(null);
  const { data, loading, error, reload } = useFetch(() => api.get('/gallery'), []);
  const items = (data?.items || []).filter((g) => cat === 'All' || g.category === cat);
  const present = new Set((data?.items || []).map((g) => g.category));
  return (
    <>
      <Seo title="Gallery" description="Photographs of our artworks, interiors and handcrafted collections." path="/gallery" />
      <PageHero eyebrow="Gallery" title="Moments of craft" />
      <section className="section"><div className="container-x">
        <div className="mb-10 flex flex-wrap gap-2">
          {CATS.filter((c) => c === 'All' || present.has(c)).map((c) => (
            <button key={c} aria-pressed={cat === c} onClick={() => setCat(c)} className={cx('min-h-[44px] border px-5 text-sm', cat === c ? 'border-charcoal bg-charcoal text-white' : 'border-charcoal/30 hover:border-gold')}>{c}</button>
          ))}
        </div>
        {loading ? <Skeleton className="h-72" /> : error ? <ErrorState error={error} onRetry={reload} /> : !items.length ? <Empty title="Gallery coming soon" /> : (
          <div className="columns-2 gap-3 md:columns-3 lg:columns-4 [&>*]:mb-3">
            {items.map((g, i) => (
              <button key={g._id} className="group relative block w-full overflow-hidden bg-ivory" onClick={() => setLight(i)} aria-label={`Open ${g.title || 'item'}`}>
                {g.type === 'video'
                  ? <div className="grid aspect-video w-full place-items-center bg-charcoal text-white"><Play /></div>
                  : <img src={g.url} alt={g.alt || g.title || ''} loading="lazy" className="w-full transition-transform duration-500 group-hover:scale-105" />}
              </button>
            ))}
          </div>
        )}
      </div></section>
      <Lightbox items={items} index={light} onClose={() => setLight(null)} onIndex={setLight} />
    </>
  );
}

/* ---------- Contact ---------- */
export function Contact() {
  const { settings } = useSettings();
  const c = settings.contact || {};
  const wa = waLink(c.whatsapp, 'Hello!');
  const seo = settings.seo?.pages?.contact || {};
  const has = c.phones?.length || c.email || c.address || wa || c.openingHours;
  return (
    <>
      <Seo title={seo.title || 'Contact Us'} description={seo.description || 'Get in touch with us.'} path="/contact" />
      <PageHero eyebrow="Contact" title="Let’s talk" text="Questions about a piece, a space or an order? Write to us." />
      <section className="section"><div className="container-x grid gap-12 md:grid-cols-5">
        <div className="space-y-6 md:col-span-2">
          {!has && <p className="text-sm text-charcoal/65">Contact details will be added soon. Please use the form.</p>}
          {c.phones?.map((p) => <a key={p} href={`tel:${p}`} className="flex items-center gap-3 hover:text-gold"><Phone size={18} className="text-gold" />{p}</a>)}
          {wa && <a href={wa} target="_blank" rel="noreferrer" className="flex items-center gap-3 hover:text-gold"><MessageCircle size={18} className="text-gold" />Chat on WhatsApp</a>}
          {c.email && <a href={`mailto:${c.email}`} className="flex items-center gap-3 hover:text-gold"><Mail size={18} className="text-gold" />{c.email}</a>}
          {c.address && <p className="flex gap-3"><MapPin size={18} className="mt-1 shrink-0 text-gold" /><span className="whitespace-pre-line">{c.address}</span></p>}
          {c.openingHours && <p className="flex gap-3"><Clock size={18} className="mt-1 shrink-0 text-gold" /><span className="whitespace-pre-line">{c.openingHours}</span></p>}
          {c.mapsUrl && <a href={c.mapsUrl} target="_blank" rel="noreferrer" className="btn-outline">Open in Google Maps</a>}
        </div>
        <div className="bg-white p-6 sm:p-10 md:col-span-3"><ContactForm /></div>
      </div>
      {c.mapsEmbedUrl && <div className="container-x mt-12"><MapEmbed url={c.mapsEmbedUrl} openUrl={c.mapsUrl} /></div>}
      </section>
    </>
  );
}

