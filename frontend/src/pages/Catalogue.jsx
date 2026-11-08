import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Search } from 'lucide-react';
import { api } from '../services/api';
import { qs, useFetch, useDebounced } from '../utils';
import { Seo, PageHero, ProductCard, ProductGridSkeleton, Empty, ErrorState } from '../components/ui';
import { useSettings } from '../context';
import NotFound from './NotFound';

export default function Catalogue({ slug, title, intro, pageKey, path }) {
  const { settings } = useSettings();
  const [search, setSearch] = useState('');
  const [featured, setFeatured] = useState(false);
  const [page, setPage] = useState(1);
  const q = useDebounced(search);
  const cats = useFetch(() => api.get('/categories'), []);
  const all = cats.data?.items || [];
  const me = all.find((c) => c.slug === slug);
  const kids = me ? all.filter((c) => c.parent && String(c.parent) === String(me._id)) : [];
  const parent = me?.parent ? all.find((c) => String(c._id) === String(me.parent)) : null;
  const { data, loading, error, reload } = useFetch(
    () => api.get(`/products${qs({ category: slug, search: q, featured: featured ? 'true' : '', page, limit: 12 })}`),
    [slug, q, featured, page]
  );
  const seo = settings.seo?.pages?.[pageKey] || {};
  return (
    <>
      <Seo title={seo.title || title} description={seo.description || intro} path={path} />
      <PageHero eyebrow={parent ? parent.name : 'Collection'} title={title} text={intro} />
      {(kids.length > 0 || parent) && (
        <nav aria-label="Sub-collections" className="border-b border-choc/15 bg-canvas">
          <div className="container-x flex flex-wrap gap-2 py-4">
            <Link to={parent ? `/collections/${parent.slug}` : `/collections/${slug}`} className={`inline-flex min-h-[44px] items-center border px-4 text-xs font-extrabold uppercase tracking-[0.16em] ${!parent ? 'border-choc bg-choc text-canvas' : 'border-choc/30 hover:bg-choc hover:text-canvas'}`}>All</Link>
            {(parent ? all.filter((c) => String(c.parent) === String(parent._id)) : kids).map((c) => (
              <Link key={c._id} to={`/collections/${c.slug}`} aria-current={c.slug === slug ? 'page' : undefined} className={`inline-flex min-h-[44px] items-center border px-4 text-xs font-extrabold uppercase tracking-[0.16em] ${c.slug === slug ? 'border-choc bg-choc text-canvas' : 'border-choc/30 hover:bg-choc hover:text-canvas'}`}>{c.name}</Link>
            ))}
          </div>
        </nav>
      )}
      <section className="section">
        <div className="container-x">
          <div className="mb-10 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <label className="relative block w-full sm:max-w-sm">
              <span className="sr-only">Search products</span>
              <Search size={18} className="absolute left-0 top-1/2 -translate-y-1/2 text-charcoal/50" />
              <input className="field pl-7" placeholder="Search by name" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
            </label>
            <div className="flex gap-2" role="group" aria-label="Filter">
              {[['All', false], ['Featured', true]].map(([l, v]) => (
                <button key={l} onClick={() => { setFeatured(v); setPage(1); }} aria-pressed={featured === v}
                  className={`min-h-[44px] border px-5 text-sm transition-colors ${featured === v ? 'border-charcoal bg-charcoal text-white' : 'border-charcoal/30 hover:border-gold'}`}>{l}</button>
              ))}
            </div>
          </div>
          {loading ? <ProductGridSkeleton /> : error ? <ErrorState error={error} onRetry={reload} /> : !data.items.length ? (
            <Empty title={q || featured ? 'No matching products' : 'Collection coming soon'} text={q || featured ? 'Try a different search.' : 'New pieces will appear here shortly.'} />
          ) : (
            <>
              <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 lg:grid-cols-4">{data.items.map((p) => <ProductCard key={p._id} p={p} />)}</div>
              {data.pages > 1 && (
                <div className="mt-14 flex items-center justify-center gap-4 text-sm">
                  <button className="btn-outline" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
                  <span>Page {data.page} of {data.pages}</span>
                  <button className="btn-outline" disabled={page >= data.pages} onClick={() => setPage(page + 1)}>Next</button>
                </div>
              )}
            </>
          )}
        </div>
      </section>
    </>
  );
}

/** /collections/:slug : any category or sub-collection of the two product segments. */
export function CollectionRoute() {
  const { slug } = useParams();
  const { data, loading, error, reload } = useFetch(() => api.get('/categories'), []);
  if (loading) return <div className="container-x py-16"><ProductGridSkeleton /></div>;
  if (error) return <ErrorState error={error} onRetry={reload} />;
  const c = data.items.find((x) => x.slug === slug);
  if (!c) return <NotFound />;
  return <Catalogue key={slug} slug={slug} title={c.name} intro={c.description || ''} pageKey={slug} path={`/collections/${slug}`} />;
}
