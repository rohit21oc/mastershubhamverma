import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useSettings } from '../context';
import { Seo, PageHero } from '../components/ui';
import { listOf } from '../components/Brand';
import TranslateToggle from '../components/Translate';

/** Blog: the full text of every article (Hindi), each next to the clipping it came from. Edited in Admin > Achievements & Press. */
export default function Blog() {
  const { settings } = useSettings();
  const items = listOf(settings, 'articles');
  const seo = settings.seo?.pages?.blog || {};
  return (
    <>
      <Seo title={seo.title || 'ब्लॉग'} description={seo.description || 'अख़बारों और परीक्षा-पुस्तकों में शुभम वर्मा और उनकी शीशे की कला के बारे में लेख।'} path="/blog" />
      <PageHero eyebrow="ब्लॉग" title="खबरों में शुभम वर्मा" text="अख़बारों और प्रतियोगी परीक्षा की पुस्तकों में शुभम वर्मा और उनकी टूटे शीशे की कला का ज़िक्र।" />
      <div lang="hi" className="bg-canvas">
        <div className="container-x pt-6"><TranslateToggle /></div>
        <div className="container-x space-y-16 py-10 md:py-14">
          {items.map((a, n) => (
            <article key={`${a.title}${n}`} id={`article-${n + 1}`} className="scroll-mt-32 grid gap-8 border-b border-choc/15 pb-16 last:border-0 md:grid-cols-[minmax(0,320px)_1fr] md:gap-12">
              {a.image && (
                <a href={a.image} target="_blank" rel="noopener noreferrer" className="block self-start border border-choc/15 bg-white/50" aria-label={`${a.title} — अख़बार की कतरन खोलें`}>
                  <img src={a.image} alt={a.title} loading="lazy" className="w-full" />
                  <span className="block px-3 py-2 text-xs text-choc/60">कतरन बड़ी करने के लिए छुएँ</span>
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
          <p className="text-center"><Link to="/contact" className="btn-gold">शुभम वर्मा से संपर्क करें <ArrowRight size={14} /></Link></p>
        </div>
      </div>
    </>
  );
}
