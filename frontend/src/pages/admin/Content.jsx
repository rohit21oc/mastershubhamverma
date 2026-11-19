import { useEffect, useState } from 'react';
import { Trash2, Plus, ArrowUp, ArrowDown, ExternalLink } from 'lucide-react';
import { admin } from '../../services/api';
import { useToast, useAuth } from '../../context';
import { Spinner } from '../../components/ui';
import { useFetch } from '../../utils';
import { DEFAULT_POLICY } from '../Policies';
import { DEFAULT_LISTS } from '../../components/Brand';
import { RichEditor } from '../../components/RichText';
import { aboutToHtml } from '../../components/about';
import { storyToHtml } from '../../components/story';
import { PageTitle, FormRow, Check, ImageField, TagsField, PasswordInput } from './kit';

const get = (o, path) => path.split('.').reduce((a, k) => (a == null ? a : a[k]), o);
const setIn = (o, path, v) => {
  const keys = path.split('.');
  const out = { ...o };
  let cur = out;
  keys.forEach((k, i) => {
    if (i === keys.length - 1) cur[k] = v;
    else { cur[k] = { ...(cur[k] || {}) }; cur = cur[k]; }
  });
  return out;
};

/** Loads a settings document, edits it with local state, saves with PUT. */
function useDoc(path, key) {
  const toast = useToast();
  const { data, loading, error, reload } = useFetch(() => admin.get(path), []);
  const [doc, setDoc] = useState(null);
  const [saving, setSaving] = useState(false);
  useEffect(() => { if (data) setDoc(data[key] || {}); }, [data, key]);
  const set = (p, v) => setDoc((d) => setIn(d, p, v));
  const save = async (pick) => {
    setSaving(true);
    try { const body = pick(doc); const r = await admin.put(path, body); setDoc(r[key]); toast('Saved. The website is updated.'); } catch (e) { toast(e.message, 'error'); }
    setSaving(false);
  };
  return { doc, loading, error, reload, set, save, saving, setDoc };
}

function Shell({ d, title, sub, children, onSave }) {
  if (d.error) return <div className="a-card p-8 text-center text-sm"><p className="text-red-700">{d.error.message}</p><button className="a-btn-ghost mt-3" onClick={d.reload}>Retry</button></div>;
  if (d.loading || !d.doc) return <div className="grid place-items-center py-20"><Spinner /></div>;
  return (
    <>
      <PageTitle title={title} sub={sub}>
        <a href="/" target="_blank" rel="noreferrer" className="a-btn-ghost"><ExternalLink size={16} /> Preview site</a>
        <button className="a-btn-primary" disabled={d.saving} onClick={onSave}>{d.saving ? 'Saving…' : 'Save changes'}</button>
      </PageTitle>
      <div className="a-card space-y-5 p-5">{children}</div>
    </>
  );
}

const T = ({ d, p, label, rows, hint, type }) => (
  <FormRow label={label} hint={hint}>
    {rows ? <textarea className="a-input" rows={rows} value={get(d.doc, p) || ''} onChange={(e) => d.set(p, e.target.value)} />
      : <input className="a-input" type={type || 'text'} value={get(d.doc, p) || ''} onChange={(e) => d.set(p, e.target.value)} />}
  </FormRow>
);

// Accepts either the bare URL or the whole <iframe ...> snippet from Google Maps.
const embedSrc = (v) => (v.match(/src=["']([^"']+)["']/)?.[1] || v).trim();

/* ---------- Contact info ---------- */
export function ContactInfo() {
  const d = useDoc('/settings', 'settings');
  return (
    <Shell d={d} title="Contact information" sub="Shown on the Contact page, footer and WhatsApp button." onSave={() => d.save((x) => ({ contact: x.contact || {}, social: x.social || {}, notifications: x.notifications || {} }))}>
      <FormRow label="Phone numbers"><TagsField value={d.doc?.contact?.phones || []} onChange={(v) => d.set('contact.phones', v)} placeholder="Add a number and press Enter" /></FormRow>
      <T d={d} p="contact.whatsapp" label="WhatsApp number" hint="With country code, e.g. 919876543210" />
      <T d={d} p="contact.email" label="Email" type="email" />
      <T d={d} p="contact.address" label="Address" rows={3} />
      <T d={d} p="contact.openingHours" label="Opening hours" rows={2} />
      <T d={d} p="contact.mapsUrl" label="Google Maps link" hint="The “Share → Copy link” URL from Google Maps." />
      <FormRow label="Google Maps embed (optional)" hint="Google Maps → Share → Embed a map → copy HTML. Paste the whole thing here; we pick out the link.">
        <textarea className="a-input" rows={2} value={d.doc?.contact?.mapsEmbedUrl || ''} onChange={(e) => d.set('contact.mapsEmbedUrl', embedSrc(e.target.value))} />
      </FormRow>
      <h2 className="border-t border-stone-200 pt-5 font-serif text-lg">Email alerts</h2>
      <p className="-mt-2 text-sm text-stone-500">When someone sends an enquiry or message, you get an alert at your business email (sent through Brevo, set up in the server settings). The website does not send any email to customers; reply to them from your own email app, call or WhatsApp.</p>
      <h2 className="pt-2 font-serif text-lg">Social media</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        {['instagram', 'facebook', 'youtube', 'pinterest'].map((s) => <T key={s} d={d} p={`social.${s}`} label={s[0].toUpperCase() + s.slice(1)} />)}
      </div>
    </Shell>
  );
}

/* ---------- About ---------- */
export function AboutAdmin() {
  const d = useDoc('/settings', 'settings');
  return (
    <Shell d={d} title="About us & owner" sub="The owner profile appears on the homepage and the About page." onSave={() => d.save((x) => ({ about: x.about || {}, owner: x.owner || {} }))}>
      <h2 className="font-serif text-lg">Owner profile</h2>
      <Check label="Show owner profile on the website" checked={d.doc?.owner?.visible !== false} onChange={(v) => d.set('owner.visible', v)} />
      <div className="grid gap-4 sm:grid-cols-2">
        <T d={d} p="owner.name" label="Name" hint="Leave empty to use the brand name." />
        <T d={d} p="owner.role" label="Role" hint="e.g. Founder & Artist" />
      </div>
      <h3 className="pt-2 font-serif text-base">Home page: top of the first screen</h3>
      <FormRow label="Name plate image" hint="The big MASTER SHUBHAM VERMA plate at the top. Leave empty to use the built-in plate. A wide image (about 16:9) works best."><ImageField value={d.doc?.owner?.heroPlate} onChange={(v) => d.set('owner.heroPlate', v)} folder="branding" /></FormRow>
      <T d={d} p="owner.heroTagline" label="Line under the plate" rows={2} hint="Separate each title with a | sign. Leave empty to use the built-in line." />
      <T d={d} p="owner.heroChips" label="Three boxes beside the photo" rows={3} hint="One per line: Label | /page-address, for example  Shattered Glass Art | /shattered-glass-art. Leave empty to use the built-in three." />
      <T d={d} p="owner.heroQuote" label="Home page: line beside the photo" hint="Leave empty to use the built-in line." />
      <T d={d} p="owner.heroText" label="Home page: short text beside the photo" rows={4} hint="Leave empty to use the built-in short text (about 60 words)." />
      <T d={d} p="owner.quote" label="Favourite line (short quote)" />
      <T d={d} p="owner.bio" label="About the owner" rows={5} />
      <h3 className="pt-2 font-serif text-base">Recognition / award (optional)</h3>
      <p className="-mt-2 text-sm text-stone-500">Shown under the owner bio. Leave the title empty to hide it. Only enter what you can show proof of.</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <T d={d} p="owner.recognition.title" label="Title" hint='e.g. Titled "Grand Master" by the Asia Book of Records' />
        <T d={d} p="owner.recognition.date" label="Date" hint="e.g. Confirmed 24 August 2026" />
      </div>
      <T d={d} p="owner.recognition.detail" label="Details" rows={3} hint="What it was awarded for." />
      <div className="grid gap-4 sm:grid-cols-2">
        <T d={d} p="owner.recognition.linkText" label="Link text" hint="e.g. Read the record listing" />
        <T d={d} p="owner.recognition.link" label="Link (https://…)" type="url" />
      </div>
      <FormRow label="Owner photo" hint="Portrait photo works best (4:5)."><ImageField value={d.doc?.owner?.photo} onChange={(v) => d.set('owner.photo', v)} folder="branding" /></FormRow>
      <h2 className="border-t border-stone-200 pt-5 font-serif text-lg">Brand story</h2>
      <Check label="Show About section on the homepage" checked={d.doc?.about?.visible !== false} onChange={(v) => d.set('about.visible', v)} />
      <T d={d} p="about.intro" label="Brand introduction (headline)" />
      <FormRow label="About page text" hint="Write and format it like a document: select text, then use the toolbar (bold, headings, colour, lists, alignment, links). The starter story is loaded here for you to change. Press Save at the bottom when done.">
        {d.doc && <RichEditor initial={d.doc.about?.aboutHtml || aboutToHtml()} onChange={(h) => d.set('about.aboutHtml', h)} />}
      </FormRow>
      <FormRow label="Our Story page text (Hindi)" hint="Shown on the Our Story page. The starter Hindi story is loaded here for you to change. Press Save at the bottom when done.">
        {d.doc && <RichEditor initial={d.doc.about?.ourStoryHtml || d.doc.about?.storyHtml || storyToHtml()} onChange={(h) => d.set('about.ourStoryHtml', h)} />}
      </FormRow>
      <details className="rounded-lg border border-stone-200 p-4">
        <summary className="cursor-pointer text-sm font-medium text-stone-700">Older plain-text fields (no longer shown on the About page; kept for reference)</summary>
        <div className="mt-4 space-y-4">
          <T d={d} p="about.description" label="About description" rows={6} />
          <T d={d} p="about.story" label="Brand story" rows={6} />
          <T d={d} p="about.vision" label="Vision" rows={3} />
          <T d={d} p="about.mission" label="Mission" rows={3} />
        </div>
      </details>
      <FormRow label="About image"><ImageField value={d.doc?.about?.image} onChange={(v) => d.set('about.image', v)} folder="branding" /></FormRow>
    </Shell>
  );
}

/* ---------- Header & footer ---------- */
export function HeaderFooter() {
  const d = useDoc('/settings', 'settings');
  const nav = d.doc?.nav || [];
  const move = (i, dir) => { const n = [...nav]; const j = i + dir; if (j < 0 || j >= n.length) return; [n[i], n[j]] = [n[j], n[i]]; d.set('nav', n); };
  return (
    <Shell d={d} title="Header & footer" onSave={() => d.save((x) => ({ brandName: x.brandName, tagline: x.tagline, logo: x.logo || '', favicon: x.favicon || '', nav: (x.nav || []).map(({ label, path, visible }) => ({ label, path, visible })), footer: x.footer || {} }))}>
      <div className="grid gap-4 sm:grid-cols-2"><T d={d} p="brandName" label="Brand name" /><T d={d} p="tagline" label="Tagline" /></div>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormRow label="Logo"><ImageField value={d.doc?.logo} onChange={(v) => d.set('logo', v)} folder="branding" label="logo" /></FormRow>
        <FormRow label="Favicon"><ImageField value={d.doc?.favicon} onChange={(v) => d.set('favicon', v)} folder="branding" label="favicon" /></FormRow>
      </div>
      <div>
        <p className="mb-2 text-sm font-medium text-stone-700">Navigation</p>
        <div className="space-y-2">
          {nav.map((n, i) => (
            <div key={i} className="flex flex-wrap items-center gap-2">
              <input className="a-input !w-44" aria-label="Label" value={n.label} onChange={(e) => d.set('nav', nav.map((x, k) => (k === i ? { ...x, label: e.target.value } : x)))} />
              <input className="a-input !w-44" aria-label="Path" value={n.path} onChange={(e) => d.set('nav', nav.map((x, k) => (k === i ? { ...x, path: e.target.value } : x)))} />
              <Check label="Show" checked={n.visible} onChange={(v) => d.set('nav', nav.map((x, k) => (k === i ? { ...x, visible: v } : x)))} />
              <button className="grid h-9 w-9 place-items-center rounded hover:bg-stone-100" aria-label="Move up" onClick={() => move(i, -1)}><ArrowUp size={16} /></button>
              <button className="grid h-9 w-9 place-items-center rounded hover:bg-stone-100" aria-label="Move down" onClick={() => move(i, 1)}><ArrowDown size={16} /></button>
              <button className="grid h-9 w-9 place-items-center rounded text-red-700 hover:bg-red-50" aria-label="Remove" onClick={() => d.set('nav', nav.filter((_, k) => k !== i))}><Trash2 size={16} /></button>
            </div>
          ))}
        </div>
        <button className="a-btn-ghost mt-2" onClick={() => d.set('nav', [...nav, { label: 'New link', path: '/', visible: true }])}><Plus size={16} /> Add link</button>
      </div>
      <T d={d} p="footer.description" label="Footer description" rows={3} />
      <T d={d} p="footer.copyright" label="Copyright text" hint="The year is added automatically." />
    </Shell>
  );
}

/* ---------- SEO ---------- */
const PAGES = [['about', 'About'], ['our-story', 'Our Story'], ['our-services', 'Our Services'], ['blog', 'Blog'], ['shattered-glass-art', 'Shattered Glass Art'], ['handlooms-handicrafts', 'Handicrafts'], ['interiors', 'Interiors & Decor'], ['contact', 'Contact']];
export function SeoAdmin() {
  const d = useDoc('/settings', 'settings');
  const toast = useToast();
  const base = (d.doc?.seo?.canonicalBase || '').trim().replace(/\/+$/, '');
  const copy = async (v) => { try { await navigator.clipboard.writeText(v); toast('Copied'); } catch { toast('Copy failed, select the text and copy it', 'error'); } };
  return (
    <Shell d={d} title="SEO & website address" sub="Your domain and how Google sees your site. Plain text only. Scripts are not allowed." onSave={() => d.save((x) => ({ seo: x.seo || {} }))}>
      <div className="rounded-xl border border-gold/40 bg-amber-50/50 p-4 space-y-3">
        <h2 className="font-serif text-lg">Website address (domain)</h2>
        <T d={d} p="seo.canonicalBase" label="Your website address" hint="e.g. https://www.yourdomain.com — enter it once and press Save. It is used for the sitemap, Google links, social sharing and links in emails." />
        {base ? (
          <div className="space-y-2 text-sm">
            <p className="text-stone-600">After saving, your site files for Google are:</p>
            {[`${base}/sitemap.xml`, `${base}/robots.txt`].map((u) => (
              <div key={u} className="flex flex-wrap items-center gap-2"><code className="break-all rounded bg-white px-2 py-1">{u}</code><button type="button" className="a-btn-ghost" onClick={() => copy(u)}>Copy</button><a className="a-btn-ghost" href={u} target="_blank" rel="noreferrer"><ExternalLink size={14} /> Open</a></div>
            ))}
          </div>
        ) : <p className="text-sm text-amber-800">No address saved yet. Until you add one, the sitemap uses the server’s default address.</p>}
        <details className="text-sm text-stone-600">
          <summary className="cursor-pointer font-medium text-stone-700">How to add the site to Google Search Console</summary>
          <ol className="mt-2 list-decimal space-y-1.5 pl-5">
            <li>Open <a className="text-gold underline" href="https://search.google.com/search-console" target="_blank" rel="noreferrer">search.google.com/search-console</a> and sign in with your Google account.</li>
            <li>Choose <b>Add property</b>. “Domain” with a DNS record is the most reliable. “URL prefix” also works: enter the address above exactly.</li>
            <li>Verify ownership. For URL prefix with the HTML tag option, copy only the <code>content</code> value Google gives you and ask your developer to set it as <code>VITE_GOOGLE_SITE_VERIFICATION</code> on the website host, then redeploy.</li>
            <li>Go to <b>Sitemaps</b>, enter <code>sitemap.xml</code> and submit.</li>
            <li>Google takes a few days to list a new site. Use <b>URL inspection → Request indexing</b> on the home page to speed it up.</li>
          </ol>
          <p className="mt-2">If you move to a new domain, also add it to <code>FRONTEND_URL</code> on the server so the admin keeps working.</p>
        </details>
      </div>
      <h2 className="font-serif text-lg">Homepage</h2>
      <T d={d} p="seo.home.title" label="Title" hint="About 50–60 characters. Shown as the blue link in Google." /><T d={d} p="seo.home.description" label="Meta description" rows={2} hint="About 150 characters. Shown under the link." />
      <FormRow label="Social sharing image"><ImageField value={d.doc?.seo?.home?.ogImage} onChange={(v) => d.set('seo.home.ogImage', v)} folder="branding" /></FormRow>
      {PAGES.map(([k, l]) => (
        <div key={k} className="space-y-3 border-t border-stone-200 pt-4"><h3 className="font-serif text-lg">{l}</h3>
          <T d={d} p={`seo.pages.${k}.title`} label="Title" /><T d={d} p={`seo.pages.${k}.description`} label="Meta description" rows={2} /></div>
      ))}
    </Shell>
  );
}

/* ---------- Privacy & cookie policy ---------- */
export function PoliciesAdmin() {
  const d = useDoc('/settings', 'settings');
  const brand = d.doc?.brandName || 'MasterShubhamVerma';
  return (
    <Shell d={d} title="Privacy & cookie policy" sub="Shown at /privacy-policy and /cookie-policy and linked in the footer." onSave={() => d.save((x) => ({ policies: { privacy: x.policies?.privacy || '', cookies: x.policies?.cookies || '' } }))}>
      <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">Leave a box empty to show the standard text. The standard text is a general starting point; please have it checked by a legal adviser for your business.</p>
      {[['privacy', 'Privacy Policy'], ['cookies', 'Cookie Policy']].map(([k, l]) => (
        <div key={k} className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="font-serif text-lg">{l}</h2>
            <button type="button" className="a-btn-ghost" onClick={() => d.set(`policies.${k}`, DEFAULT_POLICY[k].replaceAll('{BRAND}', brand).replaceAll('{EMAIL}', d.doc?.contact?.email || 'your email'))}>Load standard text to edit</button></div>
          <textarea className="a-input font-mono text-xs" rows={16} value={d.doc?.policies?.[k] || ''} onChange={(e) => d.set(`policies.${k}`, e.target.value)} placeholder="Empty = standard text is shown" />
          <p className="text-xs text-stone-500">A blank line starts a new paragraph. A line starting with “## ” becomes a heading. A line starting with “- ” becomes a bullet.</p>
        </div>
      ))}
    </Shell>
  );
}

/* ---------- Homepage ---------- */
const SECTION_KEYS = [['ourServices', 'Our Services (3 boxes)'], ['records', 'Records & recognition'], ['works', 'Signature works'], ['moments', 'Moments (photo wall)'], ['press', 'In the news'], ['videos', 'Videos'], ['articles', 'Blog articles (Hindi)'], ['glass', 'Shattered Glass Art'], ['services', 'Interiors & Decor'], ['handlooms', 'Handicrafts'], ['featuredProducts', 'Featured collections'], ['owner', 'The journey'], ['gallery', 'Our work (gallery)'], ['featuredProjects', 'Featured projects'], ['artisans', 'Artisans'], ['process', 'Creative process'], ['custom', 'Custom orders'], ['testimonials', 'Letters / testimonials'], ['faq', 'FAQ'], ['contact', 'Contact form']];

/* Pages the hero buttons can point to. Picking one fills the button text (still editable). */
const PAGE_LINKS = [
  ['/', 'Home'], ['/shattered-glass-art', 'Shattered Glass Art'], ['/interiors-decor', 'Interiors & Decor'], ['/handlooms-handicrafts', 'Handicrafts'],
  ['/about', 'About'], ['/our-story', 'Our Story'], ['/gallery', 'Gallery'], ['/blog', 'Blog'], ['/projects', 'Projects'], ['/contact', 'Contact / Book a consultation'], ['/faq', 'FAQ'],
];
const DEFAULT_TEXT = { '/shattered-glass-art': 'Explore glass art', '/interiors-decor': 'See our services', '/handlooms-handicrafts': 'Shop handlooms', '/our-story': 'Read our story', '/gallery': 'View gallery', '/projects': 'See our projects', '/contact': 'Book a consultation', '/faq': 'Read the FAQ', '/': 'Home' };

function ButtonPicker({ n, text, link, onChange, collections, services }) {
  const known = new Set([...PAGE_LINKS.map(([v]) => v), ...collections.map((c) => `/collections/${c.slug}`), ...services.map((x) => `/services/${x.slug}`)]);
  const kT = n === 1 ? 'ctaText' : 'cta2Text';
  const kL = n === 1 ? 'ctaLink' : 'cta2Link';
  const pick = (v) => {
    if (!v) return onChange({ [kL]: '', [kT]: '' });
    const label = DEFAULT_TEXT[v] || collections.find((c) => `/collections/${c.slug}` === v)?.name || services.find((x) => `/services/${x.slug}` === v)?.title || '';
    onChange({ [kL]: v, ...(text ? {} : { [kT]: label }) });
  };
  return (
    <div className="grid gap-2">
      <select className="a-input" aria-label={`Button ${n} goes to`} value={link || ''} onChange={(e) => pick(e.target.value)}>
        <option value="">Button {n}: none</option>
        <optgroup label="Pages">{PAGE_LINKS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</optgroup>
        {collections.length > 0 && <optgroup label="Collections">{collections.map((c) => <option key={c._id} value={`/collections/${c.slug}`}>{c.name}</option>)}</optgroup>}
        {services.length > 0 && <optgroup label="Interior services">{services.map((x) => <option key={x._id} value={`/services/${x.slug}`}>{x.title}</option>)}</optgroup>}
        {link && !known.has(link) && <option value={link}>Custom: {link}</option>}
      </select>
      <input className="a-input" placeholder={`Button ${n} text`} value={text || ''} onChange={(e) => onChange({ [kT]: e.target.value })} />
    </div>
  );
}

export function HomepageAdmin() {
  const d = useDoc('/homepage', 'homepage');
  const prods = useFetch(() => admin.get('/products?limit=100'), []);
  const projs = useFetch(() => admin.get('/projects?limit=100'), []);
  const cats = useFetch(() => admin.get('/categories?limit=100'), []);
  const svcs = useFetch(() => admin.get('/services?limit=100'), []);
  const collections = (cats.data?.items || []).filter((c) => c.parent);
  const services = svcs.data?.items || [];
  const slides = d.doc?.slides || [];
  const upd = (i, k, v) => d.set('slides', slides.map((s, n) => (n === i ? { ...s, ...(typeof k === 'object' ? k : { [k]: v }) } : s)));
  const move = (i, dir) => { const n = [...slides]; const j = i + dir; if (j < 0 || j >= n.length) return; [n[i], n[j]] = [n[j], n[i]]; d.set('slides', n); };
  const toggleId = (field, id) => { const cur = (d.doc[field] || []).map(String); d.set(field, cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]); };
  const sel = (f) => (d.doc?.[f] || []).map(String);

  return (
    <Shell d={d} title="Homepage" sub="Hero photos, section titles, visibility and featured items."
      onSave={() => d.save((x) => ({
                slides: (x.slides || []).filter((v) => v.image).map(({ image, heading, isActive }) => ({ image, heading: heading || '', description: '', isActive: isActive !== false })),
        sections: x.sections || {}, featuredProducts: sel('featuredProducts'), featuredProjects: sel('featuredProjects'),
      }))}>
      <h2 className="font-serif text-lg">Hero photos</h2>
      <p className="-mt-2 text-sm text-stone-500">The photos beside your name on the first screen. Add one or many; with more than one they slide automatically and visitors get arrows and dots. With none, your owner photo is used. The name, role, quote and bio text are in <a className="underline" href="/admin/about">About us &amp; owner</a>.</p>
      {slides.map((s, i) => (
        <div key={i} className="space-y-3 rounded-lg border border-stone-200 p-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium">Photo {i + 1}</span>
            <span className="flex items-center gap-1">
              <Check label="Show" checked={s.isActive !== false} onChange={(v) => upd(i, 'isActive', v)} />
              <button className="grid h-9 w-9 place-items-center rounded hover:bg-stone-100" aria-label="Move up" onClick={() => move(i, -1)}><ArrowUp size={16} /></button>
              <button className="grid h-9 w-9 place-items-center rounded hover:bg-stone-100" aria-label="Move down" onClick={() => move(i, 1)}><ArrowDown size={16} /></button>
              <button className="grid h-9 w-9 place-items-center rounded text-red-700 hover:bg-red-50" aria-label="Delete photo" onClick={() => d.set('slides', slides.filter((_, k) => k !== i))}><Trash2 size={16} /></button>
            </span>
          </div>
          <ImageField value={s.image} onChange={(v) => upd(i, 'image', v)} folder="branding" />
          <input className="a-input" placeholder="Caption on the photo (optional)" value={s.heading || ''} onChange={(e) => upd(i, 'heading', e.target.value)} />
        </div>
      ))}
      <button className="a-btn-ghost" onClick={() => d.set('slides', [...slides, { isActive: true, heading: '' }])}><Plus size={16} /> Add hero photo</button>

      <h2 className="pt-4 font-serif text-lg">Sections</h2>
      {SECTION_KEYS.map(([k, l]) => (
        <div key={k} className="grid gap-2 border-t border-stone-100 pt-3 sm:grid-cols-3 sm:items-center">
          <Check label={l} checked={d.doc?.sections?.[k]?.visible !== false} onChange={(v) => d.set(`sections.${k}.visible`, v)} />
          <input className="a-input" placeholder="Custom title" value={d.doc?.sections?.[k]?.title || ''} onChange={(e) => d.set(`sections.${k}.title`, e.target.value)} />
          <input className="a-input" placeholder="Handwriting line (under the title)" aria-label={`${l}: handwriting line`} value={d.doc?.sections?.[k]?.script || ''} onChange={(e) => d.set(`sections.${k}.script`, e.target.value)} />
          <input className="a-input sm:col-span-3" placeholder="Custom description" value={d.doc?.sections?.[k]?.description || ''} onChange={(e) => d.set(`sections.${k}.description`, e.target.value)} />
        </div>
      ))}

      <h2 className="pt-4 font-serif text-lg">Featured products</h2>
      <p className="text-sm text-stone-500">Pick products to show on the homepage. If none are picked, products marked “featured” are used.</p>
      <div className="grid max-h-64 gap-1 overflow-y-auto rounded-lg border border-stone-200 p-2 sm:grid-cols-2">
        {(prods.data?.items || []).map((p) => <Check key={p._id} label={p.name} checked={sel('featuredProducts').includes(p._id)} onChange={() => toggleId('featuredProducts', p._id)} />)}
        {!prods.data?.items?.length && <p className="p-2 text-sm text-stone-500">No products yet.</p>}
      </div>
      <h2 className="pt-4 font-serif text-lg">Featured projects</h2>
      <div className="grid max-h-64 gap-1 overflow-y-auto rounded-lg border border-stone-200 p-2 sm:grid-cols-2">
        {(projs.data?.items || []).map((p) => <Check key={p._id} label={p.title} checked={sel('featuredProjects').includes(p._id)} onChange={() => toggleId('featuredProjects', p._id)} />)}
        {!projs.data?.items?.length && <p className="p-2 text-sm text-stone-500">No projects yet.</p>}
      </div>
    </Shell>
  );
}

/* ---------- Account ---------- */
export function Account() {
  const toast = useToast();
  const { admin: me, logout } = useAuth();
  const [f, setF] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    if (f.newPassword.length < 8) return toast('New password must be at least 8 characters', 'error');
    if (f.newPassword !== f.confirm) return toast('Passwords do not match', 'error');
    setBusy(true);
    try { await admin.post('/auth/change-password', { currentPassword: f.currentPassword, newPassword: f.newPassword }); toast('Password changed. Please sign in again.'); await logout(); } catch (er) { toast(er.message, 'error'); }
    setBusy(false);
  };
  return (
    <>
      <PageTitle title="Account settings" sub={`${me?.name} · ${me?.email}`} />
      <form onSubmit={submit} className="a-card max-w-lg space-y-4 p-5">
        <h2 className="font-serif text-lg">Change password</h2>
        {[['currentPassword', 'Current password', 'current-password'], ['newPassword', 'New password', 'new-password'], ['confirm', 'Confirm new password', 'new-password']].map(([k, l, ac]) => (
          <FormRow key={k} label={l}><PasswordInput autoComplete={ac} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></FormRow>
        ))}
        <button className="a-btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Change password'}</button>
      </form>
    </>
  );
}

/* ---------- Achievements & Press (personal-brand homepage lists) ---------- */
const LISTS = [
  ['achievements', 'Records & recognition', 'Certificates and records, with a photo of each. Only add what you can show proof of.', { image: true, org: 'Issued by', title: 'Title', detail: 'Details', date: 'Date', link: 'Link to the official listing (https://…)' }],
  ['works', 'Signature works', 'Your best artworks, shown large under “Signature works”.', { image: true, title: 'Name of the work', detail: 'Short description' }],
  ['moments', 'Moments (photo wall)', 'Photos from events, the studio and the work, with a short caption.', { image: true, title: 'Caption', detail: 'Extra note (optional)' }],
  ['press', 'In the news', 'Photos of newspaper clippings. Visitors can tap one to open it full size.', { image: true, title: 'Caption', detail: 'Extra note (optional)' }],
  ['news', 'News links', 'Articles published online or in newspapers. Add the link; visitors tap “Read the article”. Paste the plain address only (no ?fbclid=… part).', { org: 'Newspaper / website', title: 'Headline', date: 'Date', detail: 'Short note (optional)', link: 'Article link (https://…)' }],
  ['videos', 'Videos', 'YouTube links play on the page after a tap. Facebook and other links open on their own site. The first 6 show, the rest sit behind “Show all”.', { org: 'Where (YouTube, Facebook…)', title: 'Title', date: 'Date (optional)', detail: 'Short note (optional)', link: 'Video link (https://…)' }],
  ['articles', 'Blog articles (Hindi)', 'Full articles for the Blog page; the first three also appear on the homepage. Separate paragraphs with a blank line. The photo is the newspaper clipping or picture shown beside the article.', { image: true, org: 'Source (e.g. newspaper)', title: 'Headline', date: 'Date (optional)', detail: 'Article text', long: true }],
  ['journey', 'The journey', 'Steps of your story, in order. No photo needed.', { title: 'Heading', detail: 'What happened' }],
];

export function HighlightsAdmin() {
  const d = useDoc('/settings', 'settings');
  const [lists, setLists] = useState(null);
  useEffect(() => {
    if (!d.doc) return;
    setLists((cur) => cur || Object.fromEntries(LISTS.map(([k]) => [k, (d.doc.highlights?.[k]?.length ? d.doc.highlights[k] : DEFAULT_LISTS[k]).map((x) => ({ ...x }))])));
  }, [d.doc]);
  if (!lists || !d.doc) return <Shell d={d} title="Achievements & Press" sub="" onSave={() => {}}><span /></Shell>;
  const upd = (k, i, patch) => setLists({ ...lists, [k]: lists[k].map((x, n) => (n === i ? { ...x, ...patch } : x)) });
  const move = (k, i, dir) => { const a = [...lists[k]]; const j = i + dir; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; setLists({ ...lists, [k]: a }); };
  const clean = (arr) => arr.map(({ image, title, org, date, detail, link }) => ({ image: image || '', title: title || '', org: org || '', date: date || '', detail: detail || '', ...(link ? { link } : {}) })).filter((x) => x.title || x.image || x.detail);
  return (
    <Shell d={d} title="Achievements & Press" sub="Records, signature works, newspaper coverage and your journey, shown on the homepage."
      onSave={() => d.save((x) => ({ highlights: Object.fromEntries(LISTS.map(([k]) => [k, clean(lists[k])])) }))}>
      <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">The items below are starter content from the certificates and clippings you shared. Edit, replace the photos, add or delete items, then press Save.</p>
      {LISTS.map(([k, title, hint, fields]) => (
        <div key={k} className="space-y-3">
          <h2 className="pt-3 font-serif text-lg">{title}</h2>
          <p className="-mt-2 text-sm text-stone-500">{hint}</p>
          {lists[k].map((it, i) => (
            <div key={i} className="space-y-3 rounded-lg border border-stone-200 p-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Item {i + 1}</span>
                <span className="flex items-center gap-1">
                  <button className="grid h-9 w-9 place-items-center rounded hover:bg-stone-100" aria-label="Move up" onClick={() => move(k, i, -1)}><ArrowUp size={16} /></button>
                  <button className="grid h-9 w-9 place-items-center rounded hover:bg-stone-100" aria-label="Move down" onClick={() => move(k, i, 1)}><ArrowDown size={16} /></button>
                  <button className="grid h-9 w-9 place-items-center rounded text-red-700 hover:bg-red-50" aria-label="Delete item" onClick={() => setLists({ ...lists, [k]: lists[k].filter((_, n) => n !== i) })}><Trash2 size={16} /></button>
                </span>
              </div>
              {fields.image && <ImageField value={it.image} onChange={(v) => upd(k, i, { image: v })} folder="branding" />}
              <div className="grid gap-3 sm:grid-cols-2">
                {fields.org && <input className="a-input" placeholder={fields.org} value={it.org || ''} onChange={(e) => upd(k, i, { org: e.target.value })} />}
                <input className="a-input" placeholder={fields.title} value={it.title || ''} onChange={(e) => upd(k, i, { title: e.target.value })} />
                {fields.date && <input className="a-input" placeholder={fields.date} value={it.date || ''} onChange={(e) => upd(k, i, { date: e.target.value })} />}
              </div>
              <textarea className="a-input" rows={fields.long ? 10 : 2} placeholder={fields.detail} value={it.detail || ''} onChange={(e) => upd(k, i, { detail: e.target.value })} />
              {fields.link && <input className="a-input" type="url" placeholder={fields.link} value={it.link || ''} onChange={(e) => upd(k, i, { link: e.target.value })} />}
            </div>
          ))}
          <button className="a-btn-ghost" onClick={() => setLists({ ...lists, [k]: [...lists[k], {}] })}><Plus size={16} /> Add item</button>
        </div>
      ))}
    </Shell>
  );
}
