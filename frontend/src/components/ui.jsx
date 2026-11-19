import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { X, ChevronLeft, ChevronRight, ImageOff } from 'lucide-react';
import { cx, money, AVAIL } from '../utils';
import { useSettings } from '../context';
import { personGraph } from './seoData';

/* ---------- SEO (sets title/meta without extra deps) ---------- */
export function Seo({ title, description, image, path, raw, person }) {
  const { settings } = useSettings();
  const brand = settings.brandName || 'MasterShubhamVerma';
  useEffect(() => {
    const full = raw && title ? title : title ? `${title} | ${brand}` : brand;
    document.title = full;
    const set = (sel, attr, key, val) => {
      if (!val) return;
      let el = document.head.querySelector(sel);
      if (!el) { el = document.createElement('meta'); el.setAttribute(attr, key); document.head.appendChild(el); }
      el.setAttribute('content', val);
    };
    set('meta[name="description"]', 'name', 'description', description);
    set('meta[property="og:title"]', 'property', 'og:title', full);
    set('meta[property="og:description"]', 'property', 'og:description', description);
    const site = (settings.seo?.canonicalBase || import.meta.env.VITE_SITE_URL || window.location.origin).replace(/\/$/, '');
    const pic = image || '/brand/portrait.webp';
    set('meta[property="og:image"]', 'property', 'og:image', /^https?:/.test(pic) ? pic : site + pic);
    set('meta[name="twitter:card"]', 'name', 'twitter:card', image ? 'summary_large_image' : 'summary');
    set('meta[name="twitter:title"]', 'name', 'twitter:title', full);
    set('meta[name="twitter:description"]', 'name', 'twitter:description', description);
    set('meta[property="og:type"]', 'property', 'og:type', 'website');
    set('meta[property="og:site_name"]', 'property', 'og:site_name', brand);
    // The domain saved in Admin > SEO wins; before it is set, fall back to the build setting, then the address being visited.
    const base = settings.seo?.canonicalBase || import.meta.env.VITE_SITE_URL || window.location.origin;
    if (base && path !== undefined) {
      const url = base.replace(/\/$/, '') + (path === '/' ? '' : path);
      let link = document.head.querySelector('link[rel="canonical"]');
      if (!link) { link = document.createElement('link'); link.rel = 'canonical'; document.head.appendChild(link); }
      link.href = url;
      set('meta[property="og:url"]', 'property', 'og:url', url);
    }
    // Person data for "Shubham Verma" searches (home and About pages only)
    if (person) {
      let ld = document.getElementById('ld-person');
      if (!ld) { ld = document.createElement('script'); ld.id = 'ld-person'; ld.type = 'application/ld+json'; document.head.appendChild(ld); }
      const sameAs = Object.values(settings.social || {}).filter((u) => /^https?:\/\//.test(u || ''));
      ld.textContent = JSON.stringify(personGraph(site, { image: image || '/brand/portrait.webp', sameAs })).replace(/</g, '\\u003c');
    }
  }, [title, description, image, path, brand, raw, person, settings.seo?.canonicalBase, settings.social]);
  return null;
}

/* ---------- small pieces ---------- */
export const Spinner = ({ className }) => (
  <span className={cx('inline-block h-5 w-5 animate-spin rounded-full border-2 border-current border-t-transparent', className)} aria-label="Loading" />
);

export const Skeleton = ({ className }) => <div className={cx('animate-pulse bg-charcoal/10', className)} />;

export function Empty({ title = 'Nothing here yet', text, action }) {
  return (
    <div className="mx-auto max-w-md py-16 text-center">
      <p className="font-serif text-xl">{title}</p>
      {text && <p className="mt-2 text-sm text-charcoal/70">{text}</p>}
      {action}
    </div>
  );
}

export function ErrorState({ error, onRetry }) {
  return (
    <div className="mx-auto max-w-md py-16 text-center">
      <p className="font-serif text-xl">Could not load this section</p>
      <p className="mt-2 text-sm text-charcoal/70">{error?.message}</p>
      {onRetry && <button className="btn-outline mt-5" onClick={onRetry}>Try again</button>}
    </div>
  );
}

export function SectionHead({ eyebrow, title, text, align = 'left', action }) {
  return (
    <div className={cx('mb-10 flex flex-col gap-4 md:mb-14 md:flex-row md:items-end md:justify-between', align === 'center' && 'items-center text-center md:flex-col md:items-center')}>
      <div className="max-w-2xl">
        {eyebrow && <p className="eyebrow mb-3">{eyebrow}</p>}
        <h2 className="text-3xl leading-tight md:text-4xl">{title}</h2>
        {text && <p className="mt-4 text-charcoal/75">{text}</p>}
      </div>
      {action}
    </div>
  );
}

export function PageHero({ title, text, eyebrow }) {
  return (
    <section className="bg-ivory">
      <div className="container-x py-14 md:py-20">
        {eyebrow && <p className="eyebrow mb-3">{eyebrow}</p>}
        <motion.h1 initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }} className="max-w-3xl text-4xl md:text-5xl">{title}</motion.h1>
        {text && <p className="mt-4 max-w-2xl text-charcoal/75">{text}</p>}
      </div>
    </section>
  );
}

/** `natural`: show the whole picture at its own proportions (no cropping); otherwise it fills a fixed-ratio box. */
export function Img({ src, alt = '', className, ratio = 'aspect-square', natural = false, ...rest }) {
  const [bad, setBad] = useState(false);
  if (!src || bad) {
    return (
      <div className={cx(ratio, 'flex items-center justify-center bg-ivory text-charcoal/30', className)} role="img" aria-label={alt || 'No image'}>
        <ImageOff size={28} />
      </div>
    );
  }
  return <img src={src} alt={alt} loading="lazy" onError={() => setBad(true)} className={cx(natural ? 'h-auto w-full' : cx(ratio, 'w-full object-cover'), className)} {...rest} />;
}

/* ---------- product card ---------- */
export function ProductCard({ p }) {
  const price = p.showPrice && p.price != null ? money(p.price) : 'Price on Request';
  return (
    <Link to={`/products/${p.slug}`} className="group block">
      <div className="overflow-hidden bg-ivory">
        <Img src={p.images?.[0]?.url} alt={p.images?.[0]?.alt || p.name} ratio="aspect-[4/5]" className="!object-contain transition-transform duration-500 group-hover:scale-105" />
      </div>
      <div className="pt-4">
        <p className="text-xs uppercase tracking-widest text-gold">{p.category?.name}</p>
        <h3 className="mt-1 text-lg leading-snug">{p.name}</h3>
        {p.shortDescription && <p className="mt-1 line-clamp-2 text-sm text-charcoal/70">{p.shortDescription}</p>}
        <p className="mt-2 flex items-center justify-between text-sm">
          <span className="font-medium">{price}</span>
          <span className="text-charcoal/60">{AVAIL[p.availability]}</span>
        </p>
      </div>
    </Link>
  );
}

export function ProductGridSkeleton({ n = 8 }) {
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 lg:grid-cols-4">
      {Array.from({ length: n }).map((_, i) => (
        <div key={i}>
          <Skeleton className="aspect-[4/5]" />
          <Skeleton className="mt-4 h-4 w-2/3" />
          <Skeleton className="mt-2 h-3 w-1/3" />
        </div>
      ))}
    </div>
  );
}

/* ---------- lightbox ---------- */
export function Lightbox({ items, index, onClose, onIndex }) {
  const open = index != null;
  useEffect(() => {
    if (!open) return undefined;
    const key = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') onIndex((index + 1) % items.length);
      if (e.key === 'ArrowLeft') onIndex((index - 1 + items.length) % items.length);
    };
    document.addEventListener('keydown', key);
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', key); document.body.style.overflow = ''; };
  }, [open, index, items, onClose, onIndex]);
  const it = open ? items[index] : null;
  return (
    <AnimatePresence>
      {open && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}
          className="fixed inset-0 z-[90] flex items-center justify-center bg-black/90 p-4" role="dialog" aria-modal="true" aria-label="Image viewer" onClick={onClose}>
          <button className="absolute right-3 top-3 grid h-11 w-11 place-items-center text-white" onClick={onClose} aria-label="Close"><X /></button>
          {items.length > 1 && (
            <>
              <button className="absolute left-2 grid h-11 w-11 place-items-center text-white" aria-label="Previous" onClick={(e) => { e.stopPropagation(); onIndex((index - 1 + items.length) % items.length); }}><ChevronLeft size={32} /></button>
              <button className="absolute right-2 grid h-11 w-11 place-items-center text-white" aria-label="Next" onClick={(e) => { e.stopPropagation(); onIndex((index + 1) % items.length); }}><ChevronRight size={32} /></button>
            </>
          )}
          <div className="max-h-full max-w-5xl" onClick={(e) => e.stopPropagation()}>
            {it.type === 'video' ? <Video src={it.url} className="max-h-[80vh]" controls autoPlay />
              : <img src={it.url} alt={it.alt || it.title || ''} className="max-h-[82vh] max-w-full object-contain" />}
            {(it.title || it.description) && (
              <p className="mt-3 text-center text-sm text-white/80">{it.title}{it.description ? ` — ${it.description}` : ''}</p>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// video: direct file or YouTube/Vimeo link
export function Video({ src, className, ...rest }) {
  const yt = src.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([\w-]{6,})/);
  if (yt) return <iframe title="Video" className={cx('aspect-video w-full max-w-4xl', className)} src={`https://www.youtube.com/embed/${yt[1]}`} allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen />;
  const vm = src.match(/vimeo\.com\/(\d+)/);
  if (vm) return <iframe title="Video" className={cx('aspect-video w-full max-w-4xl', className)} src={`https://player.vimeo.com/video/${vm[1]}`} allowFullScreen />;
  return <video src={src} className={className} {...rest} />;
}

/* ---------- modal ---------- */
export function Modal({ open, onClose, title, children, wide }) {
  useEffect(() => {
    if (!open) return undefined;
    const key = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', key);
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', key); document.body.style.overflow = ''; };
  }, [open, onClose]);
  return (
    <AnimatePresence>
      {open && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }}
          className="fixed inset-0 z-[80] flex items-end justify-center bg-black/50 sm:items-center sm:p-4" onMouseDown={onClose}>
          <motion.div initial={{ y: 24, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 24, opacity: 0 }} transition={{ duration: 0.2 }}
            role="dialog" aria-modal="true" aria-label={title}
            className={cx('max-h-[92vh] w-full overflow-y-auto bg-white shadow-xl sm:rounded-xl', wide ? 'sm:max-w-3xl' : 'sm:max-w-lg')} onMouseDown={(e) => e.stopPropagation()}>
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-stone-200 bg-white px-5 py-4">
              <h2 className="font-serif text-lg">{title}</h2>
              <button onClick={onClose} className="grid h-10 w-10 place-items-center" aria-label="Close"><X size={20} /></button>
            </div>
            <div className="p-5">{children}</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
