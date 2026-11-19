import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, ArrowUp, ArrowDown, Search, Star } from 'lucide-react';
import { admin } from '../../services/api';
import { useToast } from '../../context';
import { Modal, Spinner } from '../../components/ui';
import { qs, useFetch, useDebounced, money } from '../../utils';
import { PageTitle, ConfirmDialog, Pager, ActiveBadge, FormRow, Check, ImageField, ImagesField, TagsField, PairsField } from './kit';

const GALLERY_CATS = ['Shattered Glass Art', 'Interiors', 'Handlooms', 'Handicrafts', 'General'];

/* ---------- field renderer ---------- */
function Field({ f, form, set, ctx }) {
  const v = form[f.name];
  const body = (() => {
    switch (f.type) {
      case 'textarea': return <textarea className="a-input" rows={f.rows || 4} value={v || ''} onChange={(e) => set(f.name, e.target.value)} />;
      case 'number': return <input className="a-input" type="number" min="0" value={v ?? ''} onChange={(e) => set(f.name, e.target.value === '' ? null : Number(e.target.value))} />;
      case 'check': return <Check label={f.label} checked={v} onChange={(x) => set(f.name, x)} />;
      case 'select': {
        const opts = f.options || ctx[f.name] || [];
        return (
          <select className="a-input" value={v || ''} onChange={(e) => set(f.name, e.target.value)}>
            <option value="">Select…</option>
            {opts.map((o) => <option key={o.value ?? o} value={o.value ?? o}>{o.label ?? o}</option>)}
          </select>
        );
      }
      case 'mediaUrl': return (
        <div className="space-y-3">
          <ImageField value={form.type === 'video' ? '' : v} onChange={(x) => set(f.name, x)} folder={f.folder} />
          <input className="a-input" placeholder="…or paste an image / video URL (YouTube, Vimeo, MP4)" value={v || ''} onChange={(e) => set(f.name, e.target.value)} />
        </div>
      );
      case 'image': return <ImageField value={v} onChange={(x) => set(f.name, x)} folder={f.folder} />;
      case 'images': return <ImagesField value={v || []} onChange={(x) => set(f.name, x)} folder={f.folder} />;
      case 'tags': return <TagsField value={v || []} onChange={(x) => set(f.name, x)} />;
      case 'pairs': return <PairsField value={v || []} onChange={(x) => set(f.name, x)} a={f.a} b={f.b} aLabel={f.aLabel} bLabel={f.bLabel} />;
      default: return <input className="a-input" value={v || ''} onChange={(e) => set(f.name, e.target.value)} />;
    }
  })();
  if (f.type === 'check') return body;
  return <FormRow label={f.label} hint={f.hint}>{body}</FormRow>;
}

/* ---------- generic CRUD page ---------- */
function ResourcePage({ cfg }) {
  const toast = useToast();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const q = useDebounced(search);
  const list = useFetch(() => admin.get(`${cfg.path}${qs({ page, search: q, limit: cfg.reorder ? 100 : 15 })}`), [page, q]);
  const [editing, setEditing] = useState(null); // null | {} (new) | item
  const [form, setForm] = useState({});
  const [saving, setSaving] = useState(false);
  const [del, setDel] = useState(null);
  const [ctx, setCtx] = useState({});

  useEffect(() => {
    (cfg.fields || []).filter((f) => f.load).forEach((f) => f.load().then((opts) => setCtx((c) => ({ ...c, [f.name]: opts }))).catch(() => {}));
  }, [cfg]);

  const open = (item) => { setEditing(item || {}); setForm(item ? { ...cfg.defaults, ...item, category: item.category?._id || item.category } : { ...cfg.defaults }); };
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const save = async (e) => {
    e.preventDefault();
    const err = cfg.validate?.(form);
    if (err) return toast(err, 'error');
    setSaving(true);
    try {
      const body = Object.fromEntries(Object.entries(form).filter(([k]) => !['_id', '__v', 'createdAt', 'updatedAt', 'deletedAt'].includes(k)));
      if (editing._id) await admin.put(`${cfg.path}/${editing._id}`, body); else await admin.post(cfg.path, body);
      toast(editing._id ? 'Saved' : 'Created');
      setEditing(null);
      list.reload();
    } catch (er) { toast(er.message, 'error'); }
    setSaving(false);
  };

  const remove = async () => {
    setSaving(true);
    try { await admin.del(`${cfg.path}/${del._id}`); toast('Deleted'); setDel(null); list.reload(); } catch (er) { toast(er.message, 'error'); }
    setSaving(false);
  };

  const toggle = async (item, field) => {
    try { await admin.put(`${cfg.path}/${item._id}`, { [field]: !item[field] }); list.reload(); } catch (er) { toast(er.message, 'error'); }
  };

  const move = async (i, d) => {
    const items = [...list.data.items];
    const j = i + d;
    if (j < 0 || j >= items.length) return;
    [items[i], items[j]] = [items[j], items[i]];
    try { await admin.put(`${cfg.path}/reorder`, { ids: items.map((x) => x._id) }); list.reload(); } catch (er) { toast(er.message, 'error'); }
  };

  const items = list.data?.items || [];
  return (
    <>
      <PageTitle title={cfg.title} sub={cfg.sub}>
        <button className="a-btn-primary" onClick={() => open()}><Plus size={16} /> Add {cfg.singular}</button>
      </PageTitle>
      <div className="a-card overflow-hidden">
        {cfg.search !== false && (
          <div className="relative border-b border-stone-200 p-3">
            <Search size={16} className="absolute left-6 top-1/2 -translate-y-1/2 text-stone-400" />
            <input className="a-input pl-9" placeholder={`Search ${cfg.title.toLowerCase()}`} value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} aria-label="Search" />
          </div>
        )}
        {list.loading ? <div className="grid place-items-center py-16"><Spinner /></div> : list.error ? (
          <div className="p-8 text-center text-sm"><p className="text-red-700">{list.error.message}</p><button className="a-btn-ghost mt-3" onClick={list.reload}>Retry</button></div>
        ) : !items.length ? (
          <div className="p-12 text-center"><p className="font-serif text-lg">No {cfg.title.toLowerCase()} yet</p><p className="mt-1 text-sm text-stone-500">Add your first {cfg.singular} to get started.</p><button className="a-btn-primary mt-4" onClick={() => open()}><Plus size={16} /> Add {cfg.singular}</button></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px]">
              <thead className="bg-stone-50"><tr>{cfg.columns.map((c) => <th key={c.label} className="a-th">{c.label}</th>)}<th className="a-th text-right">Actions</th></tr></thead>
              <tbody className="divide-y divide-stone-100">
                {items.map((it, i) => (
                  <tr key={it._id}>
                    {cfg.columns.map((c) => <td key={c.label} className="a-td">{c.render(it, { toggle: (f) => toggle(it, f) })}</td>)}
                    <td className="a-td">
                      <div className="flex items-center justify-end gap-1">
                        {cfg.reorder && !q && <>
                          <button className="grid h-9 w-9 place-items-center rounded hover:bg-stone-100" aria-label="Move up" onClick={() => move(i, -1)}><ArrowUp size={16} /></button>
                          <button className="grid h-9 w-9 place-items-center rounded hover:bg-stone-100" aria-label="Move down" onClick={() => move(i, 1)}><ArrowDown size={16} /></button>
                        </>}
                        <button className="grid h-9 w-9 place-items-center rounded hover:bg-stone-100" aria-label="Edit" onClick={() => open(it)}><Pencil size={16} /></button>
                        <button className="grid h-9 w-9 place-items-center rounded text-red-700 hover:bg-red-50" aria-label="Delete" onClick={() => setDel(it)}><Trash2 size={16} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {!cfg.reorder && <Pager data={list.data} page={page} setPage={setPage} />}
      </div>

      <Modal open={!!editing} onClose={() => setEditing(null)} title={`${editing?._id ? 'Edit' : 'Add'} ${cfg.singular}`} wide>
        <form onSubmit={save} className="space-y-5">
          {cfg.fields.map((f) => <Field key={f.name} f={f} form={form} set={set} ctx={ctx} />)}
          <div className="sticky bottom-0 -mx-5 -mb-5 flex justify-end gap-2 border-t border-stone-200 bg-white px-5 py-4">
            <button type="button" className="a-btn-ghost" onClick={() => setEditing(null)}>Cancel</button>
            <button className="a-btn-primary" disabled={saving}>{saving ? 'Saving…' : 'Save'}</button>
          </div>
        </form>
      </Modal>
      <ConfirmDialog open={!!del} busy={saving} onClose={() => setDel(null)} onConfirm={remove}
        text={`Delete "${del?.name || del?.title || del?.question || 'this item'}"? ${cfg.deleteNote || 'This cannot be undone.'}`} />
    </>
  );
}

const thumb = (url) => url ? <img src={url} alt="" className="h-12 w-12 rounded object-cover" /> : <div className="h-12 w-12 rounded bg-stone-100" />;
const loadCats = () => admin.get('/categories?limit=100').then((d) => {
  const byId = Object.fromEntries(d.items.map((c) => [c._id, c]));
  return d.items.map((c) => ({ value: c._id, label: c.parent && byId[c.parent] ? `${byId[c.parent].name} › ${c.name}` : c.name }));
});
const loadSegments = () => admin.get('/categories?limit=100').then((d) => d.items.filter((c) => !c.parent).map((c) => ({ value: c._id, label: c.name })));

const PRODUCTS = {
  title: 'Products', singular: 'product', path: '/products', sub: 'Items shown in the Shattered Glass Art and Handlooms & Handicrafts catalogues.',
  deleteNote: 'It will be removed from the website.',
  defaults: { isActive: true, availability: 'IN_STOCK', images: [], colours: [], specifications: [], variations: [], showPrice: false },
  validate: (f) => (!f.name?.trim() ? 'Product name is required' : !f.category ? 'Choose a category' : null),
  columns: [
    { label: 'Image', render: (p) => thumb(p.images?.[0]?.url) },
    { label: 'Name', render: (p) => <div><p className="font-medium">{p.name}</p><p className="text-xs text-stone-500">{p.category?.name}</p></div> },
    { label: 'Price', render: (p) => (p.price != null ? `${money(p.price)}${p.showPrice ? '' : ' (hidden)'}` : 'On request') },
    { label: 'Featured', render: (p, { toggle }) => <button aria-label="Toggle featured" aria-pressed={p.isFeatured} onClick={() => toggle('isFeatured')}><Star size={18} className={p.isFeatured ? 'fill-gold text-gold' : 'text-stone-300'} /></button> },
    { label: 'Status', render: (p, { toggle }) => <button onClick={() => toggle('isActive')} aria-label="Toggle active"><ActiveBadge on={p.isActive} /></button> },
  ],
  fields: [
    { name: 'name', label: 'Product name' },
    { name: 'category', label: 'Category', type: 'select', load: loadCats },
    { name: 'shortDescription', label: 'Short description', type: 'textarea', rows: 2 },
    { name: 'description', label: 'Full description', type: 'textarea', rows: 6 },
    { name: 'images', label: 'Photographs (first is the cover)', type: 'images', folder: 'shattered-glass-art' },
    { name: 'material', label: 'Material' },
    { name: 'dimensions', label: 'Dimensions' },
    { name: 'artisan', label: 'Artisan / maker (handlooms & handicrafts)' },
    { name: 'origin', label: 'Origin (place of making)' },
    { name: 'technique', label: 'Craft technique' },
    { name: 'colours', label: 'Colours', type: 'tags' },
    { name: 'variations', label: 'Variations', type: 'pairs', a: 'name', b: 'options', aLabel: 'e.g. Size', bLabel: 'Options, comma separated' },
    { name: 'specifications', label: 'Specifications', type: 'pairs', a: 'label', b: 'value', aLabel: 'Label', bLabel: 'Value' },
    { name: 'price', label: 'Price (INR, optional)', type: 'number' },
    { name: 'showPrice', label: 'Show price on website', type: 'check' },
    { name: 'availability', label: 'Availability', type: 'select', options: [{ value: 'IN_STOCK', label: 'In stock' }, { value: 'MADE_TO_ORDER', label: 'Made to order' }, { value: 'OUT_OF_STOCK', label: 'Out of stock' }] },
    { name: 'slug', label: 'URL slug', hint: 'Leave blank to generate from the name.' },
    { name: 'isFeatured', label: 'Featured on website', type: 'check' },
    { name: 'isActive', label: 'Visible on website', type: 'check' },
  ],
};

const CATEGORIES = {
  title: 'Categories', singular: 'category', path: '/categories', reorder: true, search: false,
  sub: 'Two top-level segments (Shattered Glass Art, Handlooms & Handicrafts) with sub-collections under them. Pick a parent to make a sub-collection.',
  defaults: { isActive: true }, validate: (f) => (!f.name?.trim() ? 'Name is required' : null),
  columns: [
    { label: 'Image', render: (c) => thumb(c.image) },
    { label: 'Name', render: (c) => <span className="font-medium">{c.name}</span> },
    { label: 'Level', render: (c) => (c.parent ? 'Sub-collection' : 'Segment') },
    { label: 'Slug', render: (c) => c.slug },
    { label: 'Status', render: (c) => <ActiveBadge on={c.isActive} /> },
  ],
  fields: [
    { name: 'name', label: 'Name' }, { name: 'parent', label: 'Parent segment (leave empty for a top-level segment)', type: 'select', load: loadSegments, loadKey: 'parent' },
    { name: 'description', label: 'Description', type: 'textarea', rows: 3 },
    { name: 'image', label: 'Cover image (shown on the homepage)', type: 'image', folder: 'categories' },
    { name: 'isActive', label: 'Visible', type: 'check' },
  ],
};

const SERVICES = {
  title: 'Services', singular: 'service', path: '/services', reorder: true, search: false,
  sub: 'Only publish services you actually offer.',
  defaults: { isActive: true, features: [], images: [] }, validate: (f) => (!f.title?.trim() ? 'Title is required' : null),
  columns: [
    { label: 'Image', render: (s) => thumb(s.images?.[0]?.url) },
    { label: 'Title', render: (s) => <span className="font-medium">{s.title}</span> },
    { label: 'Status', render: (s, { toggle }) => <button onClick={() => toggle('isActive')}><ActiveBadge on={s.isActive} /></button> },
  ],
  fields: [
    { name: 'title', label: 'Title' }, { name: 'shortDescription', label: 'Short description', type: 'textarea', rows: 2 },
    { name: 'description', label: 'Description', type: 'textarea', rows: 6 }, { name: 'approach', label: 'Design approach', type: 'textarea', rows: 4 }, { name: 'features', label: 'Features', type: 'tags' },
    { name: 'images', label: 'Images', type: 'images', folder: 'services' }, { name: 'isActive', label: 'Visible on website', type: 'check' },
  ],
};

const PROJECTS = {
  title: 'Projects', singular: 'project', path: '/projects', sub: 'Portfolio shown on the Projects page (interior projects, and artworks or crafts if you pick those categories).',
  defaults: { isActive: true, images: [], category: 'Residential' }, validate: (f) => (!f.title?.trim() ? 'Title is required' : null),
  columns: [
    { label: 'Image', render: (p) => thumb(p.images?.[0]?.url) },
    { label: 'Title', render: (p) => <div><p className="font-medium">{p.title}</p><p className="text-xs text-stone-500">{[p.category, p.location].filter(Boolean).join(' · ')}</p></div> },
    { label: 'Featured', render: (p, { toggle }) => <button aria-label="Toggle featured" onClick={() => toggle('isFeatured')}><Star size={18} className={p.isFeatured ? 'fill-gold text-gold' : 'text-stone-300'} /></button> },
    { label: 'Status', render: (p, { toggle }) => <button onClick={() => toggle('isActive')}><ActiveBadge on={p.isActive} /></button> },
  ],
  fields: [
    { name: 'title', label: 'Title' },
    { name: 'category', label: 'Category', type: 'select', options: ['Residential', 'Commercial', 'Decor', 'Shattered Glass Art', 'Handicrafts', 'Other'] },
    { name: 'location', label: 'Location (optional)' }, { name: 'description', label: 'Description', type: 'textarea', rows: 5 },
    { name: 'approach', label: 'Design approach', type: 'textarea', rows: 4 },
    { name: 'images', label: 'Photographs', type: 'images', folder: 'interiors' },
    { name: 'isFeatured', label: 'Featured on homepage', type: 'check' }, { name: 'isActive', label: 'Visible on website', type: 'check' },
  ],
};

const GALLERY = {
  title: 'Gallery', singular: 'gallery item', path: '/gallery', reorder: true, search: false,
  sub: 'Photographs and videos shown on the public Gallery page.',
  defaults: { isActive: true, type: 'image', category: 'General' }, validate: (f) => (!f.url ? 'Add an image or a video link' : null),
  columns: [
    { label: 'Preview', render: (g) => (g.type === 'video' ? <div className="grid h-12 w-12 place-items-center rounded bg-stone-800 text-xs text-white">Video</div> : thumb(g.url)) },
    { label: 'Title', render: (g) => <div><p className="font-medium">{g.title || 'Untitled'}</p><p className="text-xs text-stone-500">{g.category}</p></div> },
    { label: 'Status', render: (g, { toggle }) => <button onClick={() => toggle('isActive')}><ActiveBadge on={g.isActive} /></button> },
  ],
  fields: [
    { name: 'type', label: 'Type', type: 'select', options: [{ value: 'image', label: 'Image' }, { value: 'video', label: 'Video (link or file URL)' }] },
    { name: 'url', label: 'Image or video', type: 'mediaUrl', folder: 'gallery' },
    { name: 'title', label: 'Title' }, { name: 'description', label: 'Description' }, { name: 'alt', label: 'Alt text' },
    { name: 'category', label: 'Category', type: 'select', options: GALLERY_CATS },
    { name: 'isActive', label: 'Visible on website', type: 'check' },
  ],
};

const FAQS = {
  title: 'FAQ', singular: 'question', path: '/faqs', reorder: true, search: false,
  defaults: { isActive: true }, validate: (f) => (!f.question?.trim() || !f.answer?.trim() ? 'Question and answer are required' : null),
  columns: [
    { label: 'Question', render: (f) => <span className="font-medium">{f.question}</span> },
    { label: 'Status', render: (f, { toggle }) => <button onClick={() => toggle('isActive')}><ActiveBadge on={f.isActive} /></button> },
  ],
  fields: [{ name: 'question', label: 'Question' }, { name: 'answer', label: 'Answer', type: 'textarea', rows: 5 }, { name: 'isActive', label: 'Visible on website', type: 'check' }],
};

const ARTISANS = {
  title: 'Artisans', singular: 'artisan', path: '/artisans', reorder: true, search: false,
  sub: 'Makers and craftspeople shown in “Artisans & creative process” on the homepage.',
  defaults: { isActive: true }, validate: (f) => (!f.name?.trim() ? 'Name is required' : null),
  columns: [
    { label: 'Photo', render: (a) => thumb(a.photo) },
    { label: 'Name', render: (a) => <div><p className="font-medium">{a.name}</p><p className="text-xs text-stone-500">{[a.craft, a.origin].filter(Boolean).join(' · ')}</p></div> },
    { label: 'Status', render: (a, { toggle }) => <button onClick={() => toggle('isActive')}><ActiveBadge on={a.isActive} /></button> },
  ],
  fields: [
    { name: 'name', label: 'Name' }, { name: 'craft', label: 'Craft (e.g. Handloom weaving)' }, { name: 'origin', label: 'Origin / village' },
    { name: 'bio', label: 'Short story', type: 'textarea', rows: 4 }, { name: 'photo', label: 'Photo', type: 'image', folder: 'artisans' },
    { name: 'isActive', label: 'Visible on website', type: 'check' },
  ],
};

const TESTIMONIALS = {
  title: 'Testimonials', singular: 'testimonial', path: '/testimonials', reorder: true, search: false,
  sub: 'Only add real words from real customers. The homepage “Letters” section stays hidden until you add one.',
  defaults: { isActive: true }, validate: (f) => (!f.name?.trim() || !f.text?.trim() ? 'Name and text are required' : null),
  columns: [
    { label: 'Name', render: (t) => <div><p className="font-medium">{t.name}</p><p className="text-xs text-stone-500">{t.location}</p></div> },
    { label: 'Text', render: (t) => <span className="line-clamp-2 text-sm">{t.text}</span> },
    { label: 'Status', render: (t, { toggle }) => <button onClick={() => toggle('isActive')}><ActiveBadge on={t.isActive} /></button> },
  ],
  fields: [
    { name: 'name', label: 'Customer name' }, { name: 'location', label: 'City (optional)' }, { name: 'text', label: 'Their words', type: 'textarea', rows: 5 },
    { name: 'isActive', label: 'Visible on website', type: 'check' },
  ],
};

export const Artisans = () => <ResourcePage cfg={ARTISANS} />;
export const Testimonials = () => <ResourcePage cfg={TESTIMONIALS} />;
export const Products = () => <ResourcePage cfg={PRODUCTS} />;
export const Categories = () => <ResourcePage cfg={CATEGORIES} />;
export const Services = () => <ResourcePage cfg={SERVICES} />;
export const Projects = () => <ResourcePage cfg={PROJECTS} />;
export const GalleryAdmin = () => <ResourcePage cfg={GALLERY} />;
export const Faqs = () => <ResourcePage cfg={FAQS} />;
