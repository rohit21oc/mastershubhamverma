import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { api } from '../services/api';
import { useSettings } from '../context';
import { useFetch, cx } from '../utils';
import { Seo, PageHero, ProductCard, Skeleton } from '../components/ui';
import { ServiceList } from '../components/Sections';
import { Heading } from '../components/Editorial';

const SEGMENTS = [
  { id: 'glass', slug: 'shattered-glass-art', to: '/shattered-glass-art', title: 'Shattered Glass Art', script: 'broken, then reborn', text: 'Original artworks, wall pieces and sculptures made from shattered glass.' },
  { id: 'interiors', to: '/interiors-decor', title: 'Interiors & Decor', script: 'rooms with a point of view', text: 'Spaces designed around the way you live and work.' },
  { id: 'handlooms', slug: 'handlooms-handicrafts', to: '/handlooms-handicrafts', title: 'Handlooms & Handicrafts', script: 'woven slowly, by hand', text: 'Handwoven textiles and handcrafted objects from skilled artisans.' },
];

function Products({ slug, to, title }) {
  const { data, loading } = useFetch(() => api.get(`/products?category=${slug}&limit=8`), [slug]);
  const items = data?.items || [];
  if (loading) return <Skeleton className="h-72" />;
  if (!items.length) return <p className="border-y border-choc/20 py-10 text-center text-choc/70">Products for {title} are being added. <Link to="/contact" className="underline">Tell us what you are looking for.</Link></p>;
  return (
    <>
      <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 lg:grid-cols-4">{items.map((p) => <ProductCard key={p._id} p={p} />)}</div>
      {(data?.total || 0) > items.length && <p className="mt-8"><Link to={to} className="btn-outline">See all in {title} <ArrowRight size={14} /></Link></p>}
    </>
  );
}

/** One page for all three services: every segment with the products it contains. */
export default function OurServices() {
  const { settings } = useSettings();
  const services = useFetch(() => api.get('/services'), []);
  const seo = settings.seo?.pages?.['our-services'] || {};
  return (
    <>
      <Seo title={seo.title || 'Our Services'} description={seo.description || 'Shattered glass art, interiors and decor, handlooms and handicrafts.'} path="/our-services" />
      <PageHero eyebrow="What we do" title="Our Services" text="Three crafts under one name. Pick a craft to see everything it includes." />
      <nav aria-label="Services" className="sticky top-20 z-30 border-b border-choc/15 bg-canvas md:top-[104px]">
        <div className="container-x flex flex-wrap gap-2 py-3">
          {SEGMENTS.map((s) => <a key={s.id} href={`#${s.id}`} className="inline-flex min-h-[44px] items-center border border-choc/30 px-4 text-xs font-extrabold uppercase tracking-[0.16em] text-choc transition-colors hover:border-terra hover:text-terra">{s.title}</a>)}
        </div>
      </nav>
      {SEGMENTS.map((s, n) => (
        <section key={s.id} id={s.id} className={cx('section scroll-mt-40', n % 2 ? 'bg-ivory' : 'bg-canvas')}>
          <div className="container-x">
            <Heading label={`0${n + 1}`} title={s.title} script={s.script} text={s.text} action={<Link to={s.to} className="btn-outline">Open {s.title} <ArrowRight size={14} /></Link>} />
            {s.slug ? <Products slug={s.slug} to={s.to} title={s.title} /> : (
              (services.data?.items || []).length ? <ServiceList items={services.data.items} /> :
                <p className="border-y border-choc/20 py-10 text-center text-choc/70">Our interior services are being added. <Link to="/contact" className="underline">Book a consultation.</Link></p>
            )}
          </div>
        </section>
      ))}
    </>
  );
}
