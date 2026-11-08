import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Check } from 'lucide-react';
import { api } from '../services/api';
import { useFetch } from '../utils';
import { Seo, PageHero, Img, Empty, ErrorState, Skeleton, Lightbox, SectionHead } from '../components/ui';
import { ServiceEnquiryForm } from '../components/EnquiryForms';
import { useSettings } from '../context';
import NotFound from './NotFound';

export function Interiors() {
  const { settings } = useSettings();
  const services = useFetch(() => api.get('/services'), []);
  const projects = useFetch(() => api.get('/projects?featured=true'), []);
  const seo = settings.seo?.pages?.interiors || {};
  const list = services.data?.items || [];
  return (
    <>
      <Seo title={seo.title || 'Interiors & Decor'} description={seo.description || 'Interior design and decoration services.'} path="/interiors-decor" />
      <PageHero eyebrow="Services" title="Interiors & Decor" text="Spaces designed around the way you live and work." />
      <section className="section">
        <div className="container-x">
          {services.loading ? <Skeleton className="h-64" /> : services.error ? <ErrorState error={services.error} onRetry={services.reload} /> : !list.length ? (
            <Empty title="Services will be listed soon" text="Please use the enquiry form below to tell us what you need." />
          ) : (
            <div className="grid gap-8 md:grid-cols-2">
              {list.map((s) => (
                <Link key={s._id} to={`/services/${s.slug}`} className="group grid gap-5 border border-charcoal/15 bg-white p-5 transition-colors hover:border-gold sm:grid-cols-5">
                  <div className="overflow-hidden sm:col-span-2"><Img src={s.images?.[0]?.url} alt={s.title} ratio="aspect-[4/3]" className="transition-transform duration-500 group-hover:scale-105" /></div>
                  <div className="sm:col-span-3">
                    <h2 className="text-xl">{s.title}</h2>
                    <p className="mt-2 line-clamp-3 text-sm text-charcoal/70">{s.shortDescription}</p>
                    <span className="mt-4 inline-block text-sm font-medium group-hover:text-gold">Learn more →</span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>
      {projects.data?.items?.length > 0 && (
        <section className="section bg-white">
          <div className="container-x">
            <SectionHead eyebrow="Portfolio" title="Selected projects" action={<Link to="/projects" className="btn-outline">All projects</Link>} />
            <ProjectGrid items={projects.data.items} />
          </div>
        </section>
      )}
      <section className="section bg-ivory" id="enquire">
        <div className="container-x max-w-3xl">
          <SectionHead eyebrow="Enquire" title="Tell us about your space" align="center" />
          <div className="bg-white p-6 sm:p-10"><ServiceEnquiryForm services={list} /></div>
        </div>
      </section>
    </>
  );
}

export function ServiceDetail() {
  const { slug } = useParams();
  const { data, loading, error, reload } = useFetch(() => api.get(`/services/${slug}`), [slug]);
  const all = useFetch(() => api.get('/services'), []);
  const [light, setLight] = useState(null);
  if (loading) return <div className="container-x py-12"><Skeleton className="h-96" /></div>;
  if (error?.status === 404) return <NotFound />;
  if (error) return <ErrorState error={error} onRetry={reload} />;
  const s = data.service;
  return (
    <>
      <Seo title={s.seo?.title || s.title} description={s.seo?.description || s.shortDescription} image={s.seo?.ogImage || s.images?.[0]?.url} path={`/services/${s.slug}`} />
      <PageHero eyebrow="Interiors & Decor" title={s.title} text={s.shortDescription} />
      <section className="section">
        <div className="container-x grid gap-12 md:grid-cols-5">
          <div className="md:col-span-3">
            {s.description && <p className="whitespace-pre-line text-charcoal/80">{s.description}</p>}
            {s.features?.length > 0 && (
              <ul className="mt-8 space-y-3">{s.features.map((f) => <li key={f} className="flex gap-3"><Check size={18} className="mt-1 shrink-0 text-gold" />{f}</li>)}</ul>
            )}
            {s.images?.length > 0 && (
              <div className="mt-10 grid grid-cols-2 gap-3">
                {s.images.map((im, i) => <button key={im._id || i} onClick={() => setLight(i)} aria-label={`View image ${i + 1}`}><Img src={im.url} alt={im.alt || s.title} ratio="aspect-[4/3]" /></button>)}
              </div>
            )}
          </div>
          <aside className="md:col-span-2"><div className="bg-white p-6 md:sticky md:top-28"><h2 className="mb-5 text-xl">Enquire about this service</h2><ServiceEnquiryForm services={all.data?.items || []} defaultService={s.title} /></div></aside>
        </div>
      </section>
      <Lightbox items={s.images || []} index={light} onClose={() => setLight(null)} onIndex={setLight} />
    </>
  );
}

function ProjectGrid({ items }) {
  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((p) => (
        <Link key={p._id} to={`/projects/${p.slug}`} className="group block">
          <div className="overflow-hidden bg-ivory"><Img src={p.images?.[0]?.url} alt={p.title} ratio="aspect-[4/3]" className="transition-transform duration-500 group-hover:scale-105" /></div>
          <h3 className="mt-4 text-xl">{p.title}</h3>
          <p className="text-sm text-charcoal/60">{[p.category, p.location].filter(Boolean).join(' · ')}</p>
        </Link>
      ))}
    </div>
  );
}

export function Projects() {
  const { data, loading, error, reload } = useFetch(() => api.get('/projects'), []);
  const [cat, setCat] = useState('All');
  const cats = ['All', ...new Set((data?.items || []).map((p) => p.category).filter(Boolean))];
  const items = (data?.items || []).filter((p) => cat === 'All' || p.category === cat);
  return (
    <>
      <Seo title="Projects" description="Selected interior and decor projects." path="/projects" />
      <PageHero eyebrow="Portfolio" title="Projects" text="A look at spaces we have designed." />
      <section className="section">
        <div className="container-x">
          {loading ? <Skeleton className="h-64" /> : error ? <ErrorState error={error} onRetry={reload} /> : !data.items.length ? <Empty title="Projects coming soon" /> : (
            <>
              {cats.length > 2 && (
                <div className="mb-10 flex flex-wrap gap-2">{cats.map((c) => (
                  <button key={c} onClick={() => setCat(c)} aria-pressed={cat === c} className={`min-h-[44px] border px-5 text-sm ${cat === c ? 'border-charcoal bg-charcoal text-white' : 'border-charcoal/30 hover:border-gold'}`}>{c}</button>
                ))}</div>
              )}
              <ProjectGrid items={items} />
            </>
          )}
        </div>
      </section>
    </>
  );
}

export function ProjectDetail() {
  const { slug } = useParams();
  const { data, loading, error, reload } = useFetch(() => api.get(`/projects/${slug}`), [slug]);
  const [light, setLight] = useState(null);
  if (loading) return <div className="container-x py-12"><Skeleton className="h-96" /></div>;
  if (error?.status === 404) return <NotFound />;
  if (error) return <ErrorState error={error} onRetry={reload} />;
  const p = data.project;
  return (
    <>
      <Seo title={p.seo?.title || p.title} description={p.seo?.description || p.description?.slice(0, 160)} image={p.seo?.ogImage || p.images?.[0]?.url} path={`/projects/${p.slug}`} />
      <PageHero eyebrow={[p.category, p.location].filter(Boolean).join(' · ')} title={p.title} />
      <section className="section">
        <div className="container-x">
          {p.description && <p className="mb-10 max-w-3xl whitespace-pre-line text-charcoal/80">{p.description}</p>}
          <div className="columns-1 gap-3 sm:columns-2 lg:columns-3 [&>*]:mb-3">
            {p.images?.map((im, i) => <button key={im._id || i} className="block w-full" onClick={() => setLight(i)} aria-label={`View image ${i + 1}`}><img src={im.url} alt={im.alt || p.title} loading="lazy" className="w-full" /></button>)}
          </div>
          <Link to="/interiors-decor#enquire" className="btn-gold mt-12">Plan a similar space</Link>
        </div>
      </section>
      <Lightbox items={p.images || []} index={light} onClose={() => setLight(null)} onIndex={setLight} />
    </>
  );
}
