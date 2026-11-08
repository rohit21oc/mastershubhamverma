import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { cx } from '../utils';

/** Numbered section header: small label, big uppercase title, optional script accent and action. */
export function Heading({ label, title, script, text, action, dark, className }) {
  return (
    <div className={cx('mb-10 flex flex-col gap-5 md:mb-16 md:flex-row md:items-end md:justify-between', className)}>
      <div className="max-w-3xl">
        {label && <p className={cx('eyebrow reveal-side mb-4', dark && 'on-dark')}>{label}</p>}
        <h2 className="title-reveal text-[clamp(2rem,5vw,4.25rem)]">{title}</h2>
        {script && <p className={cx('script reveal-side mt-3 text-2xl md:text-4xl', dark ? 'text-antique' : 'text-terra')}>{script}</p>}
        {text && <p className={cx('reveal mt-5 max-w-xl', dark ? 'text-canvas/75' : 'text-choc/70')}>{text}</p>}
      </div>
      {action && <div className="reveal-right">{action}</div>}
    </div>
  );
}

/**
 * Sticky image frame beside a list. Hovering / focusing a row swaps the frame image.
 * On phones the frame is hidden and each row carries its own thumbnail, so nothing overflows.
 * items: [{ key, to, title, meta, price, image, fallback }]
 */
export function StickyShowcase({ items, dark, frameLabel }) {
  const [i, setI] = useState(0);
  if (!items?.length) return null;
  const cur = items[Math.min(i, items.length - 1)];
  return (
    <div className="grid gap-10 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:gap-16">
      <div className="hidden md:block">
        <div className="sticky top-28">
          <div className={cx('zoom-in relative aspect-[4/5] overflow-hidden', dark ? 'bg-black/30' : 'bg-sand')}>
            {items.map((it, n) => (
              <img key={it.key} src={it.image || it.fallback} alt={n === i ? it.title : ''} aria-hidden={n !== i} loading="lazy"
                className={cx('absolute inset-0 h-full w-full object-cover transition-opacity duration-500', n === i ? 'opacity-100' : 'opacity-0')} />
            ))}
          </div>
          <p className={cx('mt-3 flex justify-between text-[11px] font-extrabold uppercase tracking-[0.2em]', dark ? 'text-canvas/60' : 'text-choc/60')}>
            <span>{frameLabel}</span><span>{String(Math.min(i, items.length - 1) + 1).padStart(2, '0')} / {String(items.length).padStart(2, '0')}</span>
          </p>
          <span className="sr-only">{cur.title}</span>
        </div>
      </div>
      <ul className={cx('border-t', dark ? 'border-canvas/20' : 'border-choc/20')}>
        {items.map((it, n) => (
          <li key={it.key} style={{ '--i': Math.min(n, 5) }} className={cx('stagger border-b', dark ? 'border-canvas/20' : 'border-choc/20')}>
            <Link to={it.to} onMouseEnter={() => setI(n)} onFocus={() => setI(n)}
              className="group grid min-h-[72px] grid-cols-[64px_1fr_auto] items-center gap-4 py-5 md:grid-cols-[auto_1fr_auto] md:gap-6 md:py-7">
              <img src={it.image || it.fallback} alt="" loading="lazy" className="h-16 w-16 object-cover md:hidden" />
              <span className={cx('hidden font-display text-lg md:block', dark ? 'text-antique' : 'text-terra')}>{String(n + 1).padStart(2, '0')}</span>
              <div className="min-w-0">
                <h3 className="text-lg leading-tight transition-colors group-hover:text-terra md:text-2xl">{it.title}</h3>
                {it.price && <p className="price mt-1 text-xs md:hidden">{it.price}</p>}
                {it.meta && <p className={cx('mt-1 line-clamp-2 text-sm', dark ? 'text-canvas/65' : 'text-choc/65')}>{it.meta}</p>}
              </div>
              <div className="flex items-center gap-3 text-right">
                {it.price && <span className="price hidden text-sm md:inline md:text-base">{it.price}</span>}
                <ArrowUpRight size={20} className="shrink-0 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
