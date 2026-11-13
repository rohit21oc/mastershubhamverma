import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useSettings } from '../context';
import { Seo, PageHero } from '../components/ui';
import { listOf } from '../components/Brand';

/** Blog: the full text of every article , each next to the clipping it came from. Edited in Admin > Achievements & Press. */
export default function Blog() {
  const { settings } = useSettings();
  const items = listOf(settings, 'articles');
  const seo = settings.seo?.pages?.blog || {};
  return (
    <>
      <Seo title={seo.title || 'Shubham Verma in the News'} description={seo.description || 'Articles and exam books that mention Shubham Verma and his shattered glass art.'} path="/blog" />
      <PageHero eyebrow="Blog" title="Shubham Verma in the news" text="Newspapers and competitive-exam books that mention Shubham Verma and his broken-glass art." />
      <div className="bg-canvas">
        <div className="container-x space-y-16 py-10 md:py-14">
          {items.map((a, n) => (
            <article key={`${a.title}${n}`} id={`article-${n + 1}`} className="scroll-mt-32 grid gap-8 border-b border-choc/15 pb-16 last:border-0 md:grid-cols-[minmax(0,320px)_1fr] md:gap-12">
              {a.image && (
                <a href={a.image} target="_blank" rel="noopener noreferrer" className="block self-start border border-choc/15 bg-white/50" aria-label={`${a.title} — open the newspaper clipping`}>
                  <img src={a.image} alt={a.title} loading="lazy" className="w-full" />
                  <span className="block px-3 py-2 text-xs text-choc/60">Tap to enlarge the clipping</span>
                </a>
              )}
              <div>
                <p className="mb-3 text-xs font-extrabold text-terra">{[a.org, a.date].filter(Boolean).join(' · ')}</p>
                <h2 className="font-serif text-3xl leading-snug text-choc md:text-4xl">{a.title}</h2>
                <div className="mt-6 space-y-4 text-lg leading-[1.9] text-choc/85">
                  {(a.detail || '').split(/\n\s*\n/).map((p, i) => <p key={i} className="whitespace-pre-line">{p}</p>)}
                </div>
              </div>
            </article>
          ))}
          <p className="text-center"><Link to="/contact" className="btn-gold">Contact Shubham Verma <ArrowRight size={14} /></Link></p>
        </div>
      </div>
    </>
  );
}
