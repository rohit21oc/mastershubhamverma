import { Suspense, useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { ChevronDown, Menu, X, MessageCircle, Phone, Mail, MapPin, Clock, ArrowUp } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useSettings, useConsent } from '../context';
import CookieNotice from '../components/CookieNotice';
import { waLink, cx } from '../utils';
import { InfoBar, MapEmbed } from '../components/Sections';
import ErrorBoundary from '../components/ErrorBoundary';
import { Spinner } from '../components/ui';
import TranslateToggle from '../components/Translate';

const FALLBACK_NAV = [
  { label: 'Home', path: '/', visible: true },
  { label: 'Shattered Glass Art', path: '/shattered-glass-art', visible: true },
  { label: 'Interiors & Decor', path: '/interiors-decor', visible: true },
  { label: 'Handicrafts', path: '/handlooms-handicrafts', visible: true },
  { label: 'About', path: '/about', visible: true },
  { label: 'Our Story', path: '/our-story', visible: true },
  { label: 'Gallery', path: '/gallery', visible: true },
  { label: 'Blog', path: '/blog', visible: true },
  { label: 'Contact', path: '/contact', visible: true },
];
const SERVICE_PATHS = ['/shattered-glass-art', '/interiors-decor', '/handlooms-handicrafts'];
/** The three segments live under one "Our Services" menu item (with a dropdown), wherever they are in the saved menu. */
function groupServices(nav) {
  // old saved menus may still say "Handlooms & Handicrafts"; the segment is now simply Handicrafts
  const kids = nav.filter((n) => SERVICE_PATHS.includes(n.path)).map((n) => (/handloom/i.test(n.label || '') ? { ...n, label: 'Handicrafts' } : n));
  if (!kids.length) return nav;
  const first = nav.findIndex((n) => SERVICE_PATHS.includes(n.path));
  const out = nav.filter((n) => !SERVICE_PATHS.includes(n.path));
  out.splice(first, 0, { label: 'Our Services', path: '/our-services', children: kids });
  return out;
}

// the menu first seeded in the database; owners who never edited it get the new menu automatically
const LEGACY_NAV = ['/', '/about', '/shattered-glass-art', '/handlooms-handicrafts', '/interiors-decor', '/gallery', '/contact'].join('|');

// Header/footer show the logo only (it already contains the brand name). Upload it in Admin > Header & footer; until then the bundled logo is used.
// The bundled logo has a transparent background; on the dark footer it sits on a soft light badge.
function Brand({ settings, light }) {
  const name = settings.brandName || 'MasterShubhamVerma';
  return (
    <Link to="/" aria-label={`${name} — home`} className={cx('flex items-center', light && 'w-fit rounded-md bg-canvas px-3 py-1')}>
      <img src={settings.logo || '/logo.webp'} alt={name} width="150" height="88" className="h-16 w-auto object-contain md:h-20" />
    </Link>
  );
}

/** Menu paths saved in Admin can be typed loosely ("home", "/home", "about", a full address, "#contact"); turn them into real routes so every item works. */
function fixPath(raw, ownHosts) {
  let s = String(raw || '').trim();
  if (/^https?:\/\//i.test(s)) {
    try { const u = new URL(s); if (!ownHosts.includes(u.host)) return { path: s, external: true }; s = u.pathname + u.search + u.hash; } catch { return { path: '/', external: false }; }
  }
  if (s.startsWith('#')) s = '/' + s.slice(1);
  if (!s.startsWith('/')) s = '/' + s;
  s = s.replace(/\/+$/, '').toLowerCase() || '/';
  if (['/home', '/homepage', '/index', '/index.html'].includes(s)) s = '/';
  return { path: s, external: false };
}

/** One menu entry: a router link, or a normal link opening in a new tab when it points to another website. */
function MenuLink({ n, className, children }) {
  if (n.external) return <a href={n.path} target="_blank" rel="noreferrer noopener" className={typeof className === 'function' ? className({ isActive: false }) : className}>{children}</a>;
  return <NavLink to={n.path} end={n.path === '/'} className={className}>{children}</NavLink>;
}

export default function PublicLayout() {
  const { settings } = useSettings();
  const { reopen: reopenCookies } = useConsent();
  // Organization data for Google (knowledge panel / rich results). Built only from what the owner entered in the admin.
  useEffect(() => {
    const c = settings.contact || {};
    const base = (settings.seo?.canonicalBase || import.meta.env.VITE_SITE_URL || window.location.origin).replace(/\/$/, '');
    const data = {
      '@context': 'https://schema.org', '@type': 'LocalBusiness', name: settings.brandName || 'MasterShubhamVerma', url: base,
      ...(settings.logo ? { logo: settings.logo, image: settings.logo } : {}),
      ...(c.phones?.[0] ? { telephone: c.phones[0] } : {}), ...(c.email ? { email: c.email } : {}),
      ...(c.address ? { address: { '@type': 'PostalAddress', streetAddress: c.address.replace(/\n/g, ', ') } } : {}),
      ...(c.openingHours ? { openingHours: c.openingHours.split('\n')[0] } : {}),
      sameAs: Object.values(settings.social || {}).filter((u) => /^https?:\/\//.test(u || '')),
    };
    let el = document.getElementById('ld-org');
    if (!el) { el = document.createElement('script'); el.id = 'ld-org'; el.type = 'application/ld+json'; document.head.appendChild(el); }
    el.textContent = JSON.stringify(data).replace(/</g, '\\u003c');
    return () => el.remove();
  }, [settings]);
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { pathname, key: navKey } = useLocation();
  const ownHosts = [window.location.host, (() => { try { return new URL(settings.seo?.canonicalBase).host; } catch { return ''; } })()].filter(Boolean);
  const rawNav = settings.nav?.length && settings.nav.map((n) => n.path).join('|') !== LEGACY_NAV ? settings.nav : FALLBACK_NAV;
  const saved = rawNav.map((n) => ({ ...n, ...fixPath(n.path, ownHosts) }));
  // About and Our Story are now two pages. Menus saved earlier pointed "Our Story" at /about: move it to /our-story and make sure both entries exist.
  const stored = (() => {
    let m = saved.map((n) => (n.path === '/about' && /story/i.test(n.label) ? { ...n, path: '/our-story' } : n));
    const at = (path) => m.findIndex((n) => n.path === path);
    if (at('/about') < 0) { const i = at('/our-story'); const a = [...m]; a.splice(i < 0 ? Math.min(1, a.length) : i, 0, { label: 'About', path: '/about', visible: true }); m = a; }
    if (at('/our-story') < 0) { const i = at('/about'); const a = [...m]; a.splice(i + 1, 0, { label: 'Our Story', path: '/our-story', visible: true }); m = a; }
    return m;
  })();
  // the Blog entry is added automatically to menus saved before the blog existed (hide it in Admin > Header & footer menu if unwanted)
  const withBlog = stored.some((n) => n.path === '/blog') ? stored : (() => { const i = stored.findIndex((n) => n.path === '/contact'); const a = [...stored]; a.splice(i < 0 ? a.length : i, 0, { label: 'Blog', path: '/blog', visible: true }); return a; })();
  const nav = groupServices(withBlog.filter((n) => n.visible));
  const c = settings.contact || {};
  const wa = waLink(c.whatsapp, 'Hello, I found you on your website.');

  useEffect(() => { setOpen(false); window.scrollTo(0, 0); }, [navKey]); // navKey also changes when the same page is clicked again (Home on Home scrolls to the top)
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 10);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);
  useEffect(() => {
    if (settings.favicon) {
      let l = document.querySelector('link[rel="icon"]');
      if (!l) { l = document.createElement('link'); l.rel = 'icon'; document.head.appendChild(l); }
      l.href = settings.favicon;
    }
  }, [settings.favicon]);

  const linkCls = ({ isActive }) => cx('whitespace-nowrap text-[11px] font-extrabold uppercase tracking-[0.16em] transition-colors hover:text-antique', isActive ? 'text-antique' : 'text-canvas');
  const inServices = SERVICE_PATHS.includes(pathname) || pathname === '/our-services';

  return (
    <div className="site flex min-h-screen flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-[100] focus:bg-white focus:p-3">Skip to content</a>
      <InfoBar contact={c} />
      <header className={cx('sticky top-0 z-50 border-b transition-all', scrolled ? 'border-antique/40 bg-choc/95 backdrop-blur' : 'border-antique/25 bg-choc')}>
        <div className="mx-auto flex h-20 w-full max-w-[1400px] items-center justify-between gap-6 px-5 sm:px-8 md:h-[104px]">
          <Brand settings={settings} />
          <nav className="hidden items-center gap-6 xl:flex" aria-label="Main">
            {nav.map((n) => n.children ? (
              <div key={n.path} className="group relative">
                <NavLink to={n.path} className={() => linkCls({ isActive: inServices })}>{n.label}<ChevronDown size={14} className="ml-1 transition-transform group-hover:rotate-180 group-focus-within:rotate-180" aria-hidden="true" /></NavLink>
                <div className="invisible absolute left-1/2 top-full z-50 w-64 -translate-x-1/2 pt-3 opacity-0 transition-opacity group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100">
                  <ul className="border border-antique/40 bg-choc py-2 shadow-xl">
                    {n.children.map((c) => (
                      <li key={c.path}><NavLink to={c.path} className={({ isActive }) => cx('flex min-h-[44px] items-center px-5 text-[11px] font-extrabold uppercase tracking-[0.16em] transition-colors hover:bg-white/5 hover:text-antique', isActive ? 'text-antique' : 'text-canvas')}>{c.label}</NavLink></li>
                    ))}
                  </ul>
                </div>
              </div>
            ) : <MenuLink key={n.path} n={n} className={linkCls}>{n.label}</MenuLink>)}
          </nav>
          <Link to="/contact" className="btn-gold hidden shrink-0 whitespace-nowrap !min-h-[44px] !px-5 2xl:inline-flex">Enquire now</Link>
          <TranslateToggle className="ml-auto xl:ml-0" />
          <button className="grid h-11 w-11 shrink-0 place-items-center text-canvas xl:hidden" onClick={() => setOpen(true)} aria-label="Open menu"><Menu /></button>
        </div>
      </header>

      <AnimatePresence>
        {open && (
          <motion.div className="fixed inset-0 z-[70] bg-charcoal/60 xl:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)}>
            <motion.aside initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={{ type: 'spring', bounce: 0, duration: 0.35 }}
              className="ml-auto flex h-full w-[min(86vw,360px)] flex-col overflow-y-auto bg-choc p-6 text-canvas" onClick={(e) => e.stopPropagation()} aria-label="Menu">
              <button className="mb-6 grid h-11 w-11 place-items-center self-end text-canvas" onClick={() => setOpen(false)} aria-label="Close menu"><X /></button>
              <nav className="flex flex-col" aria-label="Mobile">
                {nav.map((n) => (
                  <div key={n.path}>
                    <MenuLink n={n} className={({ isActive }) => cx('block border-b border-white/15 py-4 font-serif text-xl', isActive && 'text-antique')}>{n.label}</MenuLink>
                    {n.children?.map((c) => <NavLink key={c.path} to={c.path} className={({ isActive }) => cx('block border-b border-white/10 py-3 pl-5 text-base text-canvas/80', isActive && 'text-antique')}>{c.label}</NavLink>)}
                  </div>
                ))}
              </nav>
              <Link to="/contact" className="btn-gold mt-8">Enquire now</Link>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      <main id="main" className="flex-1">
        <ErrorBoundary resetKey={pathname}>
          <Suspense fallback={<div className="grid min-h-[60vh] place-items-center"><Spinner /></div>}><Outlet /></Suspense>
        </ErrorBoundary>
      </main>

      <footer className="bg-charcoal text-white/80">
        {/* call-to-action band */}
        <div className="border-b border-white/10">
          <div className="container-x flex flex-col items-start justify-between gap-6 py-12 md:flex-row md:items-center">
            <div>
              <p className="eyebrow mb-2">let’s create</p>
              <h2 className="max-w-xl font-serif text-3xl text-white md:text-4xl">Have a piece or a space in mind?</h2>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link to="/contact" className="btn-gold">Send an enquiry</Link>
              {wa && <a href={wa} target="_blank" rel="noreferrer" className="btn-light">WhatsApp us</a>}
            </div>
          </div>
        </div>

        <div className="container-x grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.3fr]">
          <div>
            <Brand settings={settings} light />
            <p className="script mt-3 text-xl text-antique">{settings.tagline}</p>
            <p className="mt-4 max-w-sm text-sm">{settings.footer?.description || 'Shattered glass art, interiors & decor, and handicrafts.'}</p>
            <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-sm">
              {[['instagram', 'Instagram'], ['facebook', 'Facebook'], ['youtube', 'YouTube'], ['pinterest', 'Pinterest']].map(([k, l]) => settings.social?.[k] && (
                <a key={k} href={settings.social[k]} target="_blank" rel="noreferrer" className="underline-offset-4 hover:text-gold hover:underline">{l}</a>
              ))}
            </div>
          </div>
          <div>
            <p className="eyebrow mb-4">Collections</p>
            <ul className="text-sm">
              <li><Link className="hover:text-gold" to="/shattered-glass-art">Shattered Glass Art</Link></li>
              <li><Link className="hover:text-gold" to="/interiors-decor">Interiors &amp; Decor</Link></li>
              <li><Link className="hover:text-gold" to="/handlooms-handicrafts">Handicrafts</Link></li>
              <li><Link className="hover:text-gold" to="/projects">Projects</Link></li>
              <li><Link className="hover:text-gold" to="/gallery">Gallery</Link></li>
            </ul>
          </div>
          <div>
            <p className="eyebrow mb-4">The studio</p>
            <ul className="text-sm">
              <li><Link className="hover:text-gold" to="/about">About</Link></li>
              <li><Link className="hover:text-gold" to="/our-story">Our Story</Link></li>
              <li><Link className="hover:text-gold" to="/contact">Contact</Link></li>
              <li><Link className="hover:text-gold" to="/blog">Blog</Link></li>
              <li><Link className="hover:text-gold" to="/faq">FAQ</Link></li>
              <li><Link className="hover:text-gold" to="/privacy-policy">Privacy Policy</Link></li>
              <li><Link className="hover:text-gold" to="/cookie-policy">Cookie Policy</Link></li>
              <li><button type="button" onClick={reopenCookies} className="tap hover:text-gold">Cookie settings</button></li>
            </ul>
          </div>
          <div>
            <p className="eyebrow mb-4">Find us</p>
            <ul className="space-y-3 text-sm">
              {c.address && <li className="flex gap-2"><MapPin size={16} className="mt-0.5 shrink-0 text-gold" /><span className="whitespace-pre-line">{c.address}</span></li>}
              {c.openingHours && <li className="flex gap-2"><Clock size={16} className="mt-0.5 shrink-0 text-gold" /><span className="whitespace-pre-line">{c.openingHours}</span></li>}
              {c.phones?.map((p) => <li key={p}><a href={`tel:${p}`} className="flex items-center gap-2 hover:text-gold"><Phone size={16} className="text-gold" /> {p}</a></li>)}
              {c.email && <li><a href={`mailto:${c.email}`} className="flex items-center gap-2 break-all hover:text-gold"><Mail size={16} className="shrink-0 text-gold" /> {c.email}</a></li>}
              {!c.phones?.length && !c.email && !c.address && <li className="text-white/60">Contact details coming soon.</li>}
            </ul>
            <MapEmbed url={c.mapsEmbedUrl} openUrl={c.mapsUrl} className="mt-5 h-36 grayscale" />
          </div>
        </div>
        <div className="border-t border-white/10 py-5">
          <div className="container-x flex flex-col items-center justify-between gap-3 text-xs text-white/60 sm:flex-row">
            <span>© {new Date().getFullYear()} {settings.footer?.copyright || settings.brandName || 'MasterShubhamVerma'}</span>
            <a href="#top" onClick={(e) => { e.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); }} className="inline-flex items-center gap-1 hover:text-gold">Back to top <ArrowUp size={13} /></a>
          </div>
        </div>
      </footer>

      <CookieNotice />

      {wa && (
        <a href={wa} target="_blank" rel="noreferrer" aria-label="Chat on WhatsApp"
          className="fixed bottom-5 right-5 z-40 grid h-14 w-14 place-items-center rounded-full bg-[#1f7a4d] text-white shadow-lg transition-transform hover:scale-105">
          <MessageCircle />
        </a>
      )}
    </div>
  );
}
