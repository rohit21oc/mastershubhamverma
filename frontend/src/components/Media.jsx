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

const isFb = (u = '') => { try { return /(^|\.)facebook\.com$/.test(new URL(u).hostname); } catch { return false; } };
// Facebook can only embed public videos and posts; stories cannot be embedded at all.
const fbEmbed = (u) => {
  try {
    const x = new URL(u);
    if (/\/story\.php/.test(x.pathname)) return null;
    const video = /\/(reel|watch|videos)\b/.test(x.pathname);
    return { video, src: `https://www.facebook.com/plugins/${video ? 'video' : 'post'}.php?href=${encodeURIComponent(u)}&show_text=${video ? 'false' : 'true'}&width=${video ? 560 : 500}` };
  } catch { return null; }
};

function VideoCard({ v }) {
  const [on, setOn] = useState(false);
  const id = ytId(v.link);
  const fb = !id && isFb(v.link) ? fbEmbed(v.link) : null;
  const playable = !!id || !!fb;
  const source = v.org || (id ? 'YouTube' : 'the website');
  return (
    <li className="border border-antique/30 bg-black/20 p-1.5">
      {playable && on ? (
        <div className={fb && !fb.video ? 'min-h-[420px] bg-white' : 'aspect-video bg-black'}>
          <iframe title={v.title} loading="lazy" src={id ? `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0` : fb.src}
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen className="h-full min-h-[inherit] w-full" style={{ border: 0 }} />
        </div>
      ) : playable ? (
        <button type="button" onClick={() => setOn(true)} aria-label={`Play here: ${v.title}`} className="group relative flex aspect-video w-full flex-col items-center justify-center gap-3 overflow-hidden bg-charcoal p-4 text-center">
          {id && <img src={`https://i.ytimg.com/vi/${id}/hqdefault.jpg`} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover opacity-80 transition-opacity group-hover:opacity-100" />}
          <span className="relative grid h-14 w-14 place-items-center rounded-full border border-antique bg-black/60 text-antique"><Play size={22} aria-hidden="true" /></span>
          <span className="relative bg-black/55 px-2 py-0.5 text-xs text-canvas">{id ? 'Tap to play here' : 'Tap to play here (loads Facebook)'}</span>
        </button>
      ) : (
        <a href={v.link} target="_blank" rel="noopener noreferrer" aria-label={`Watch on ${source}: ${v.title}`} className="flex aspect-video w-full flex-col items-center justify-center gap-3 bg-charcoal p-4 text-center">
          <span className="grid h-14 w-14 place-items-center rounded-full border border-antique text-antique"><Play size={22} aria-hidden="true" /></span>
          <span className="text-xs text-canvas/70">Opens on {source}</span>
        </a>
      )}
      <div className="p-3">
        <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-antique">{[v.org, v.date].filter(Boolean).join(' · ')}</p>
        <p className="mt-1 text-sm text-canvas">{v.title}</p>
        {v.detail && <p className="mt-1 text-xs text-canvas/65">{v.detail}</p>}
        {playable && v.link && (
          <a href={v.link} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex min-h-[44px] items-center gap-1.5 text-xs text-antique underline underline-offset-4">
            {fb && on ? 'Blank or private? Open on Facebook' : `Open on ${source}`} <ExternalLink size={12} aria-hidden="true" />
          </a>
        )}
      </div>
    </li>
  );
}

export function Videos({ items, heading }) {
  const [all, setAll] = useState(false);
  if (!items?.length) return null;
  const shown = all ? items : items.slice(0, 6);
  return (
    <section id="videos" className="section sec-dark scroll-mt-20">
      <div className="container-x">
        <Heading dark label="Videos" title={heading?.title || 'Watch'} script={heading?.script || 'interviews, reels and features'} text={heading?.text ?? 'Videos and posts, opened on the site they were published on.'} />
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{shown.map((v, i) => <VideoCard key={`${v.link}${i}`} v={v} />)}</ul>
        {items.length > 6 && (
          <div className="mt-8 text-center"><button type="button" className="btn-outline on-dark" onClick={() => setAll((x) => !x)}>{all ? 'Show less' : `Show all ${items.length}`}</button></div>
        )}
      </div>
    </section>
  );
}
