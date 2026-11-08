import { useState } from 'react';
import { Plus, Minus, Phone, Mail, MapPin, MessageCircle, Clock, Play } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { api } from '../services/api';
import { useFetch, cx, waLink } from '../utils';
import { useSettings } from '../context';
import { Seo, PageHero, Img, Empty, ErrorState, Skeleton, Lightbox, SectionHead } from '../components/ui';
import { ContactForm } from '../components/EnquiryForms';
import { MapEmbed, OwnerSection } from '../components/Sections';

/* ---------- About ---------- */
export function About() {
  const { settings } = useSettings();
  const a = settings.about || {};
  const seo = settings.seo?.pages?.about || {};
  const blocks = [['Our story', a.story], ['Vision', a.vision], ['Mission', a.mission]].filter(([, t]) => t);
  return (
    <>
      <Seo title={seo.title || 'About Us'} description={seo.description || a.intro} image={a.image} path="/about" />
      <PageHero eyebrow="About us" title={a.intro || 'About MasterShubhamVerma'} />
      <section className="section">
        <div className="container-x grid gap-12 md:grid-cols-2">
          {a.image && <Img src={a.image} alt="About us" ratio="aspect-[4/5]" />}
          <div className={a.image ? '' : 'md:col-span-2 max-w-3xl'}>
            {a.description ? <p className="whitespace-pre-line text-lg text-charcoal/80">{a.description}</p>
              : <Empty title="Our story is coming soon" />}
            {blocks.map(([t, v]) => <div key={t} className="mt-10"><h2 className="text-2xl">{t}</h2><p className="mt-3 whitespace-pre-line text-charcoal/80">{v}</p></div>)}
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
      {c.mapsEmbedUrl && <div className="container-x mt-12"><MapEmbed url={c.mapsEmbedUrl} /></div>}
      </section>
    </>
  );
}

/* ---------- Privacy ---------- */
export function Privacy() {
  const { settings } = useSettings();
  const email = settings.contact?.email;
  return (
    <>
      <Seo title="Privacy Policy" description="How we handle your information." path="/privacy-policy" />
      <PageHero title="Privacy Policy" />
      <section className="section"><div className="container-x max-w-3xl space-y-6 text-charcoal/80">
        <p>This website collects the details you submit through its enquiry and contact forms (name, phone number, email, and your message) so that we can respond to you.</p>
        <p>We use this information only to answer your enquiry and follow up about your request. We do not sell your information. Purchase requests are enquiries, not confirmed orders; no payment is taken on this website.</p>
        <p>This site uses cookies only where needed for the administrator login. The spam-protection service used on forms may process technical data such as your IP address.</p>
        <p>You can ask us to correct or delete your enquiry details at any time{email ? <> by writing to <a className="text-gold underline" href={`mailto:${email}`}>{email}</a></> : ' through the contact form'}.</p>
        <p className="text-sm text-charcoal/60">This is a general template; the business owner should review it with a legal adviser before launch.</p>
      </div></section>
    </>
  );
}
