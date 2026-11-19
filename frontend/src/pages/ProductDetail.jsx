import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ZoomIn, ChevronRight } from 'lucide-react';
import { api } from '../services/api';
import { useFetch, money, AVAIL, cx } from '../utils';
import { Seo, Img, Lightbox, Modal, ProductCard, Skeleton, ErrorState } from '../components/ui';
import { PurchaseForm } from '../components/EnquiryForms';
import NotFound from './NotFound';

export default function ProductDetail() {
  const { slug } = useParams();
  const { data, loading, error, reload } = useFetch(() => api.get(`/products/${slug}`), [slug]);
  const [active, setActive] = useState(0);
  const [light, setLight] = useState(null);
  const [ask, setAsk] = useState(false);

  if (loading) return <div className="container-x grid gap-10 py-12 md:grid-cols-2"><Skeleton className="aspect-square" /><Skeleton className="h-96" /></div>;
  if (error?.status === 404) return <NotFound />;
  if (error) return <ErrorState error={error} onRetry={reload} />;

  const { product: p, related } = data;
  const imgs = p.images?.length ? p.images : [];
  const seg = p.category?.parent || p.category; // top-level segment
  const crumbCat = seg?.slug === 'handlooms-handicrafts' ? '/handlooms-handicrafts' : '/shattered-glass-art';
  const priceText = p.showPrice && p.price != null ? money(p.price) : 'Price on Request';
  const jsonLd = {
    '@context': 'https://schema.org', '@type': 'Product', name: p.name, description: p.shortDescription || p.description,
    image: imgs.map((i) => i.url),
    ...(p.showPrice && p.price != null ? { offers: { '@type': 'Offer', priceCurrency: 'INR', price: p.price } } : {}),
  };

  return (
    <>
      <Seo title={p.seo?.title || p.name} description={p.seo?.description || p.shortDescription} image={p.seo?.ogImage || imgs[0]?.url} path={`/products/${p.slug}`} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <div className="container-x py-8 md:py-12">
        <nav aria-label="Breadcrumb" className="mb-6 flex flex-wrap items-center gap-1 text-xs text-charcoal/60">
          <Link to="/" className="hover:text-gold">Home</Link><ChevronRight size={12} />
          <Link to={crumbCat} className="hover:text-gold">{seg?.slug === 'handlooms-handicrafts' ? 'Handicrafts' : seg?.name}</Link><ChevronRight size={12} />
          {p.category?.parent && <><Link to={`/collections/${p.category.slug}`} className="hover:text-gold">{p.category.name}</Link><ChevronRight size={12} /></>}
          <span className="text-charcoal">{p.name}</span>
        </nav>
        <div className="grid gap-10 md:grid-cols-2 lg:gap-16">
          <div>
            <button className="group relative block w-full overflow-hidden bg-ivory" onClick={() => imgs.length && setLight(active)} aria-label="Open image viewer">
              <Img src={imgs[active]?.url} alt={imgs[active]?.alt || p.name} ratio="aspect-square" />
              {imgs.length > 0 && <span className="absolute bottom-3 right-3 grid h-10 w-10 place-items-center bg-white/90"><ZoomIn size={18} /></span>}
            </button>
            {imgs.length > 1 && (
              <div className="mt-3 grid grid-cols-5 gap-2">
                {imgs.map((im, i) => (
                  <button key={im._id || i} onClick={() => setActive(i)} aria-label={`Image ${i + 1}`} className={cx('border-2', i === active ? 'border-gold' : 'border-transparent')}>
                    <Img src={im.url} alt="" />
                  </button>
                ))}
              </div>
            )}
          </div>
          <div>
            <p className="eyebrow">{p.category?.name}</p>
            <h1 className="mt-2 text-3xl md:text-4xl">{p.name}</h1>
            <p className="price mt-4 text-xl">{priceText}</p>
            <p className="mt-1 text-sm text-charcoal/65">{AVAIL[p.availability]}</p>
            {p.shortDescription && <p className="mt-6 text-charcoal/80">{p.shortDescription}</p>}
            <button className="btn-gold mt-8 w-full sm:w-auto" onClick={() => setAsk(true)} disabled={p.availability === 'OUT_OF_STOCK'}>Request to Purchase</button>

            <dl className="mt-10 divide-y divide-charcoal/10 border-y border-charcoal/10 text-sm">
              {p.artisan && <Row k="Artisan / maker" v={p.artisan} />}
              {p.origin && <Row k="Origin" v={p.origin} />}
              {p.technique && <Row k="Craft technique" v={p.technique} />}
              {p.material && <Row k="Material" v={p.material} />}
              {p.dimensions && <Row k="Dimensions" v={p.dimensions} />}
              {p.colours?.length > 0 && <Row k="Colours" v={p.colours.join(', ')} />}
              {p.variations?.map((v) => <Row key={v.name} k={v.name} v={v.options.join(', ')} />)}
              {p.specifications?.map((s) => <Row key={s.label} k={s.label} v={s.value} />)}
            </dl>
          </div>
        </div>
        {p.description && (
          <div className="mt-14 max-w-3xl">
            <h2 className="text-2xl">About this piece</h2>
            <p className="mt-4 whitespace-pre-line text-charcoal/80">{p.description}</p>
          </div>
        )}
        {related.length > 0 && (
          <div className="mt-20">
            <h2 className="mb-8 text-2xl">You may also like</h2>
            <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-4">{related.map((r) => <ProductCard key={r._id} p={r} />)}</div>
          </div>
        )}
      </div>
      <Lightbox items={imgs} index={light} onClose={() => setLight(null)} onIndex={setLight} />
      <Modal open={ask} onClose={() => setAsk(false)} title="Request to Purchase"><PurchaseForm product={p} /></Modal>
    </>
  );
}

const Row = ({ k, v }) => (
  <div className="grid grid-cols-3 gap-4 py-3"><dt className="text-charcoal/60">{k}</dt><dd className="col-span-2">{v}</dd></div>
);
