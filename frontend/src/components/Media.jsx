import { useState } from 'react';
import { ExternalLink, Play } from 'lucide-react';
import { Heading } from './Editorial';

const ytId = (u = '') => {
  try {
    const x = new URL(u);
    if (/(^|\.)youtube\.com$/.test(x.hostname)) return x.searchParams.get('v') || (x.pathname.startsWith('/embed/') ? x.pathname.split('/')[2] : '');
    if (x.hostname === 'youtu.be') return x.pathname.slice(1);
  } catch { /* not a URL */ }
  return '';
};

/** Newspaper / website articles as links (shown inside the Press section). */
export function NewsLinks({ items }) {
  if (!items?.length) return null;
  return (
    <div className="mt-14">
      <p className="eyebrow mb-5">Read the coverage</p>
      <ul className="grid items-start gap-4 md:grid-cols-2">
        {items.map((n, i) => (
          <li key={`${n.link}${i}`} className="border border-choc/15 bg-white/50 p-5">
            {n.image && <img src={n.image} alt="" loading="lazy" className="mb-4 block h-auto w-full" />}
            <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-gold">{[n.org, n.date].filter(Boolean).join(' · ')}</p>
            <p className="mt-2 text-lg leading-snug">{n.title}</p>
            {n.detail && <p className="mt-2 text-sm text-choc/70">{n.detail}</p>}
            {n.link && <a href={n.link} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex min-h-[44px] items-center gap-2 text-sm font-semibold underline underline-offset-4">Read the article <ExternalLink size={14} aria-hidden="true" /></a>}
          </li>
        ))}
      </ul>
    </div>
  );
}

function VideoCard({ v }) {
  const [on, setOn] = useState(false);
  const id = ytId(v.link);
  return (
    <li className="border border-antique/30 bg-black/20 p-1.5">
      {id && on ? (
        <div className="aspect-video"><iframe title={v.title} src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1`} allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen className="h-full w-full" /></div>
      ) : id ? (
        <button type="button" onClick={() => setOn(true)} aria-label={`Play video: ${v.title}`} className="flex aspect-video w-full flex-col items-center justify-center gap-3 bg-charcoal p-4 text-center">
          <span className="grid h-14 w-14 place-items-center rounded-full border border-antique text-antique"><Play size={22} aria-hidden="true" /></span>
          <span className="text-xs text-canvas/70">Plays from YouTube when you tap</span>
        </button>
      ) : (
        <a href={v.link} target="_blank" rel="noopener noreferrer" aria-label={`Watch on ${v.org || 'the web'}: ${v.title}`} className="flex aspect-video w-full flex-col items-center justify-center gap-3 bg-charcoal p-4 text-center">
          <span className="grid h-14 w-14 place-items-center rounded-full border border-antique text-antique"><Play size={22} aria-hidden="true" /></span>
          <span className="text-xs text-canvas/70">Opens on {v.org || 'the website'}</span>
        </a>
      )}
      <div className="p-3">
        <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-antique">{[v.org, v.date].filter(Boolean).join(' · ')}</p>
        <p className="mt-1 text-sm text-canvas">{v.title}</p>
        {v.detail && <p className="mt-1 text-xs text-canvas/65">{v.detail}</p>}
      </div>
    </li>
  );
}

export function Videos({ items, heading }) {
  const [all, setAll] = useState(false);
  if (!items?.length) return null;
  const shown = all ? items : items.slice(0, 6);
  return (
    <section className="section sec-dark">
      <div className="container-x">
        <Heading dark label="Videos" title={heading?.title || 'Watch'} script={heading?.script || 'interviews, reels and features'} text={heading?.text ?? 'Videos and posts, opened on the site they were published on.'} />
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{shown.map((v, i) => <VideoCard key={`${v.link}${i}`} v={v} />)}</ul>
        {items.length > 6 && (
          <div className="mt-8 text-center"><button type="button" className="btn-outline on-dark" onClick={() => setAll((x) => !x)}>{all ? 'Show fewer' : `Show all ${items.length}`}</button></div>
        )}
      </div>
    </section>
  );
}
