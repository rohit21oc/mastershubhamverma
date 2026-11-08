import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { Menu, X, MessageCircle, Phone, Mail, MapPin } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useSettings } from '../context';
import { waLink, cx } from '../utils';

const FALLBACK_NAV = [
  { label: 'Home', path: '/', visible: true },
  { label: 'About', path: '/about', visible: true },
  { label: 'Shattered Glass Art', path: '/shattered-glass-art', visible: true },
  { label: 'Handlooms & Handicrafts', path: '/handlooms-handicrafts', visible: true },
  { label: 'Interiors & Decor', path: '/interiors-decor', visible: true },
  { label: 'Gallery', path: '/gallery', visible: true },
  { label: 'Contact', path: '/contact', visible: true },
];

function Brand({ settings, light }) {
  return (
    <Link to="/" className="flex items-center gap-3">
      {settings.logo && <img src={settings.logo} alt="" className="h-9 w-auto" />}
      <span className={cx('font-serif text-xl tracking-wide md:text-2xl', light ? 'text-white' : 'text-charcoal')}>{settings.brandName || 'MasterShubhamVerma'}</span>
    </Link>
  );
}

export default function PublicLayout() {
  const { settings } = useSettings();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { pathname } = useLocation();
  const nav = (settings.nav?.length ? settings.nav : FALLBACK_NAV).filter((n) => n.visible);
  const c = settings.contact || {};
  const wa = waLink(c.whatsapp, 'Hello, I found you on your website.');

  useEffect(() => { setOpen(false); window.scrollTo(0, 0); }, [pathname]);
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

  const linkCls = ({ isActive }) => cx('text-sm tracking-wide transition-colors hover:text-gold', isActive ? 'text-gold' : 'text-charcoal');

  return (
    <div className="flex min-h-screen flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-[100] focus:bg-white focus:p-3">Skip to content</a>
      <header className={cx('sticky top-0 z-50 transition-all', scrolled ? 'border-b border-charcoal/10 bg-canvas/90 backdrop-blur' : 'bg-canvas')}>
        <div className="container-x flex h-16 items-center justify-between md:h-20">
          <Brand settings={settings} />
          <nav className="hidden items-center gap-6 lg:flex" aria-label="Main">
            {nav.map((n) => <NavLink key={n.path} to={n.path} end={n.path === '/'} className={linkCls}>{n.label}</NavLink>)}
          </nav>
          <button className="grid h-11 w-11 place-items-center lg:hidden" onClick={() => setOpen(true)} aria-label="Open menu"><Menu /></button>
        </div>
      </header>

      <AnimatePresence>
        {open && (
          <motion.div className="fixed inset-0 z-[70] bg-charcoal/60 lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)}>
            <motion.aside initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={{ type: 'spring', bounce: 0, duration: 0.35 }}
              className="ml-auto flex h-full w-[min(86vw,360px)] flex-col bg-canvas p-6" onClick={(e) => e.stopPropagation()} aria-label="Menu">
              <button className="mb-6 grid h-11 w-11 place-items-center self-end" onClick={() => setOpen(false)} aria-label="Close menu"><X /></button>
              <nav className="flex flex-col" aria-label="Mobile">
                {nav.map((n) => (
                  <NavLink key={n.path} to={n.path} end={n.path === '/'} className={({ isActive }) => cx('border-b border-charcoal/10 py-4 font-serif text-xl', isActive && 'text-gold')}>{n.label}</NavLink>
                ))}
              </nav>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      <main id="main" className="flex-1"><Outlet /></main>

      <footer className="bg-charcoal text-white/80">
        <div className="container-x grid gap-10 py-14 md:grid-cols-3">
          <div>
            <Brand settings={settings} light />
            <p className="mt-2 text-sm italic text-gold">{settings.tagline}</p>
            {settings.footer?.description && <p className="mt-4 max-w-sm text-sm">{settings.footer.description}</p>}
          </div>
          <div>
            <p className="eyebrow mb-4">Explore</p>
            <ul className="space-y-2 text-sm">
              {nav.map((n) => <li key={n.path}><Link className="hover:text-gold" to={n.path}>{n.label}</Link></li>)}
              <li><Link className="hover:text-gold" to="/faq">FAQ</Link></li>
              <li><Link className="hover:text-gold" to="/privacy-policy">Privacy Policy</Link></li>
            </ul>
          </div>
          <div>
            <p className="eyebrow mb-4">Contact</p>
            <ul className="space-y-3 text-sm">
              {c.phones?.map((p) => <li key={p}><a href={`tel:${p}`} className="flex items-center gap-2 hover:text-gold"><Phone size={16} /> {p}</a></li>)}
              {c.email && <li><a href={`mailto:${c.email}`} className="flex items-center gap-2 hover:text-gold"><Mail size={16} /> {c.email}</a></li>}
              {c.address && <li className="flex gap-2"><MapPin size={16} className="mt-0.5 shrink-0" /> <span>{c.address}</span></li>}
              {!c.phones?.length && !c.email && !c.address && <li className="text-white/50">Contact details coming soon.</li>}
            </ul>
            <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-sm">
              {[['instagram', 'Instagram'], ['facebook', 'Facebook'], ['youtube', 'YouTube'], ['pinterest', 'Pinterest']].map(([k, l]) => settings.social?.[k] && (
                <a key={k} href={settings.social[k]} target="_blank" rel="noreferrer" className="underline-offset-4 hover:text-gold hover:underline">{l}</a>
              ))}
            </div>
          </div>
        </div>
        <div className="border-t border-white/10 py-5 text-center text-xs text-white/60">
          © {new Date().getFullYear()} {settings.footer?.copyright || settings.brandName || 'MasterShubhamVerma'}
        </div>
      </footer>

      {wa && (
        <a href={wa} target="_blank" rel="noreferrer" aria-label="Chat on WhatsApp"
          className="fixed bottom-5 right-5 z-40 grid h-14 w-14 place-items-center rounded-full bg-[#1f7a4d] text-white shadow-lg transition-transform hover:scale-105">
          <MessageCircle />
        </a>
      )}
    </div>
  );
}
