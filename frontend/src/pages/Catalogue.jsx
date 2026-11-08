import { useState } from 'react';
import { Search } from 'lucide-react';
import { api } from '../services/api';
import { qs, useFetch, useDebounced } from '../utils';
import { Seo, PageHero, ProductCard, ProductGridSkeleton, Empty, ErrorState } from '../components/ui';
import { useSettings } from '../context';

export default function Catalogue({ slug, title, intro, pageKey, path }) {
  const { settings } = useSettings();
  const [search, setSearch] = useState('');
  const [featured, setFeatured] = useState(false);
  const [page, setPage] = useState(1);
  const q = useDebounced(search);
  const { data, loading, error, reload } = useFetch(
    () => api.get(`/products${qs({ category: slug, search: q, featured: featured ? 'true' : '', page, limit: 12 })}`),
    [slug, q, featured, page]
  );
  const seo = settings.seo?.pages?.[pageKey] || {};
  return (
    <>
      <Seo title={seo.title || title} description={seo.description || intro} path={path} />
      <PageHero eyebrow="Collection" title={title} text={intro} />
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
