import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Send, RefreshCw, Users, Package, Layers, FolderKanban, Image as ImageIcon, Inbox, Clock, Mail, CheckCircle2, Download, Phone, MessageCircle, Trash2, Search, Copy, Upload, Archive, Eye } from 'lucide-react';
import { admin } from '../../services/api';
import { useToast } from '../../context';
import { Modal, Spinner } from '../../components/ui';
import { useFetch, useDebounced, qs, dateFmt, waLink, refreshNotifications } from '../../utils';
import { PageTitle, ConfirmDialog, Pager, Badge, FormRow } from './kit';

const STATUSES = ['NEW', 'CONTACTED', 'IN_DISCUSSION', 'CONVERTED', 'CLOSED'];
const label = (s) => s.replace('_', ' ').toLowerCase().replace(/^\w/, (c) => c.toUpperCase());

/* ---------- Email panel: delivery log, reply, resend confirmation (used for enquiries and messages) ---------- */
const lastConfirmation = (item) => [...(item.emails || [])].reverse().find((e) => e.kind === 'CONFIRMATION');

function EmailPanel({ collection, item, onUpdated }) {
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState('');
  const log = [...(item.emails || [])].reverse();
  const run = async (what, fn, ok) => {
    setBusy(what);
    try { const d = await fn(); onUpdated(d.item); toast(ok); return true; } catch (e) { toast(e.message, 'error'); return false; } finally { setBusy(''); }
  };
  const reply = async () => {
    if (await run('reply', () => admin.post(`/${collection}/${item._id}/reply`, { subject: subject || undefined, body }), 'Email sent')) { setBody(''); setSubject(''); setOpen(false); }
  };
  return (
    <div className="rounded-lg border border-stone-200 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-medium text-stone-700">Emails</p>
        {item.email ? (
          <div className="flex flex-wrap gap-2">
            <button className="a-btn-ghost" onClick={() => setOpen(!open)}><Send size={16} /> Reply by email</button>
            <button className="a-btn-ghost" disabled={busy === 'resend'} onClick={() => run('resend', () => admin.post(`/${collection}/${item._id}/resend-confirmation`, {}), 'Confirmation sent again')}><RefreshCw size={16} /> {busy === 'resend' ? 'Sending…' : 'Resend confirmation'}</button>
          </div>
        ) : <p className="text-xs text-stone-500">No email address on this record.</p>}
      </div>
      {open && (
        <div className="mt-3 space-y-2">
          <input className="a-input" placeholder={`Subject (optional), e.g. Re: your ${collection === 'messages' ? 'message' : 'enquiry'} ${item.reference || ''}`} value={subject} onChange={(e) => setSubject(e.target.value)} maxLength={150} />
          <textarea className="a-input" rows={5} placeholder={`Write your reply to ${item.name}. It is sent from your business email; their answer comes back to you.`} value={body} onChange={(e) => setBody(e.target.value)} />
          <button className="a-btn-primary" disabled={busy === 'reply' || body.trim().length < 2} onClick={reply}>{busy === 'reply' ? 'Sending…' : `Send to ${item.email}`}</button>
        </div>
      )}
      {log.length ? (
        <ul className="mt-3 space-y-1.5 text-xs">
          {log.map((e, i) => (
            <li key={i} className="flex flex-wrap items-center gap-2 rounded bg-stone-50 px-2.5 py-1.5">
              <Badge kind={e.status}>{e.status === 'SENT' ? 'Sent' : e.status === 'FAILED' ? 'Failed' : 'Skipped'}</Badge>
              <span className="font-medium">{e.kind === 'OWNER' ? 'Alert to you' : e.kind === 'CONFIRMATION' ? 'Confirmation to customer' : e.kind}</span>
              {e.to && <span className="text-stone-500">{e.to}</span>}
              <span className="text-stone-400">{dateFmt(e.at)}</span>
              {e.error && <span className="w-full text-red-700">{e.error}</span>}
            </li>
          ))}
        </ul>
      ) : <p className="mt-3 text-xs text-stone-500">No emails recorded yet.</p>}
    </div>
  );
}

function MailBadge({ item }) {
  const c = lastConfirmation(item);
  if (!c) return <span className="text-xs text-stone-400">—</span>;
  return <Badge kind={c.status}>{c.status === 'SENT' ? 'Emailed' : c.status === 'FAILED' ? 'Email failed' : 'Not emailed'}</Badge>;
}

function Loading() { return <div className="grid place-items-center py-20"><Spinner /></div>; }
function Failed({ e, retry }) { return <div className="a-card p-8 text-center text-sm"><p className="text-red-700">{e.message}</p><button className="a-btn-ghost mt-3" onClick={retry}>Retry</button></div>; }

/* ---------- Dashboard ---------- */
export function Dashboard() {
  const { data, loading, error, reload } = useFetch(() => admin.get('/dashboard'), []);
  if (loading) return <Loading />;
  if (error) return <Failed e={error} retry={reload} />;
  const c = data.counts;
  const cards = [
    ['Total products', c.totalProducts, Package], ['Active products', c.activeProducts, CheckCircle2], ['Services', c.totalServices, Layers],
    ['Projects', c.totalProjects, FolderKanban], ['Gallery items', c.totalGallery, ImageIcon], ['New enquiries', c.newEnquiries, Inbox],
    ['Pending enquiries', c.pendingEnquiries, Clock], ['Contact messages', c.totalMessages, Mail],
  ];
  return (
    <>
      <PageTitle title="Dashboard" sub="A live summary of your website.">
        <Link to="/admin/products" className="a-btn-primary">Add product</Link>
        <Link to="/admin/gallery" className="a-btn-ghost">Add to gallery</Link>
        <Link to="/admin/enquiries" className="a-btn-ghost">View enquiries</Link>
      </PageTitle>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {cards.map(([t, n, Icon]) => (
          <div key={t} className="a-card p-4"><Icon size={18} className="text-gold" /><p className="mt-3 font-serif text-3xl">{n}</p><p className="text-sm text-stone-500">{t}</p></div>
        ))}
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <div className="a-card">
          <h2 className="border-b border-stone-200 p-4 font-serif text-lg">Recent enquiries</h2>
          {data.recentEnquiries.length ? data.recentEnquiries.map((e) => (
            <Link key={e._id} to="/admin/enquiries" className="flex items-center justify-between gap-3 border-b border-stone-100 p-4 text-sm last:border-0 hover:bg-stone-50">
              <span><span className="font-medium">{e.name}</span><br /><span className="text-stone-500">{e.itemName}</span></span><Badge kind={e.status}>{label(e.status)}</Badge>
            </Link>
          )) : <p className="p-6 text-sm text-stone-500">No enquiries yet.</p>}
        </div>
        <div className="a-card">
          <h2 className="border-b border-stone-200 p-4 font-serif text-lg">Recent products</h2>
          {data.recentProducts.length ? data.recentProducts.map((p) => (
            <Link key={p._id} to="/admin/products" className="flex items-center gap-3 border-b border-stone-100 p-4 text-sm last:border-0 hover:bg-stone-50">
              {p.images?.[0] ? <img src={p.images[0].url} alt="" className="h-10 w-10 rounded object-cover" /> : <div className="h-10 w-10 rounded bg-stone-100" />}
              <span className="font-medium">{p.name}</span>
            </Link>
          )) : <p className="p-6 text-sm text-stone-500">No products yet.</p>}
        </div>
        <div className="a-card lg:col-span-2">
          <h2 className="border-b border-stone-200 p-4 font-serif text-lg">Recent activity</h2>
          {data.recentActivity.length ? data.recentActivity.map((a) => (
            <p key={a._id} className="flex flex-wrap justify-between gap-2 border-b border-stone-100 px-4 py-3 text-sm last:border-0">
              <span><span className="font-medium">{a.action}</span> {a.entity} {a.summary && <span className="text-stone-500">— {a.summary}</span>}</span><span className="text-stone-500">{dateFmt(a.createdAt)}</span>
            </p>
          )) : <p className="p-6 text-sm text-stone-500">No activity yet.</p>}
        </div>
      </div>
    </>
  );
}

/* ---------- Enquiries ---------- */
export function Enquiries() {
  const toast = useToast();
  const [f, setF] = useState({ status: '', type: '', from: '', to: '', search: '' });
  const [page, setPage] = useState(1);
  const search = useDebounced(f.search);
  const query = { status: f.status, type: f.type, from: f.from, to: f.to, search };
  const list = useFetch(() => admin.get(`/enquiries${qs({ ...query, page })}`), [f.status, f.type, f.from, f.to, search, page]);
  const [sel, setSel] = useState(null);
  const [note, setNote] = useState('');
  const [del, setDel] = useState(null);
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => { setF({ ...f, [k]: e.target.value }); setPage(1); };

  const patch = async (body) => {
    setBusy(true);
    try { const d = await admin.patch(`/enquiries/${sel._id}`, body); setSel(d.item); setNote(''); list.reload(); toast('Updated'); } catch (e) { toast(e.message, 'error'); }
    setBusy(false);
  };
  const openEnquiry = (e) => {
    setSel(e); setNote('');
    if (e.isRead === false) { admin.patch(`/enquiries/${e._id}`, { isRead: true }).then(() => { list.reload(); refreshNotifications(); }).catch(() => {}); }
  };
  const remove = async () => {
    setBusy(true);
    try { await admin.del(`/enquiries/${del._id}`); toast('Deleted'); setDel(null); setSel(null); list.reload(); refreshNotifications(); } catch (e) { toast(e.message, 'error'); }
    setBusy(false);
  };
  const exportCsv = async () => { try { await admin.downloadCsv(qs(query)); } catch (e) { toast(e.message, 'error'); } };

  const items = list.data?.items || [];
  return (
    <>
      <PageTitle title="Enquiries" sub="Purchase requests and service enquiries."><button className="a-btn-ghost" onClick={exportCsv}><Download size={16} /> Export CSV</button></PageTitle>
      <div className="a-card overflow-hidden">
        <div className="grid gap-2 border-b border-stone-200 p-3 sm:grid-cols-2 lg:grid-cols-5">
          <div className="relative"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" /><input className="a-input pl-9" placeholder="Name, phone, email, reference" value={f.search} onChange={set('search')} aria-label="Search" /></div>
          <select className="a-input" value={f.status} onChange={set('status')} aria-label="Status"><option value="">All statuses</option>{STATUSES.map((s) => <option key={s} value={s}>{label(s)}</option>)}</select>
          <select className="a-input" value={f.type} onChange={set('type')} aria-label="Type"><option value="">All types</option><option value="PRODUCT">Product</option><option value="SERVICE">Service</option></select>
          <input className="a-input" type="date" value={f.from} onChange={set('from')} aria-label="From date" />
          <input className="a-input" type="date" value={f.to} onChange={set('to')} aria-label="To date" />
        </div>
        {list.loading ? <Loading /> : list.error ? <Failed e={list.error} retry={list.reload} /> : !items.length ? <p className="p-12 text-center text-sm text-stone-500">No enquiries match.</p> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px]">
              <thead className="bg-stone-50"><tr>{['Reference', 'Customer', 'For', 'Type', 'Date', 'Status', 'Email'].map((h) => <th key={h} className="a-th">{h}</th>)}</tr></thead>
              <tbody className="divide-y divide-stone-100">
                {items.map((e) => (
                  <tr key={e._id} className="cursor-pointer hover:bg-stone-50" onClick={() => openEnquiry(e)}>
                    <td className="a-td font-mono text-xs">{e.isRead === false && <span className="mr-1.5 inline-block h-2 w-2 rounded-full bg-red-500 align-middle" title="Unread" />}{e.reference}</td>
                    <td className="a-td"><p className={e.isRead === false ? 'font-bold' : 'font-medium'}>{e.name}</p><p className="text-xs text-stone-500">{e.phone}</p></td>
                    <td className="a-td">{e.itemName}</td><td className="a-td">{label(e.type)}</td><td className="a-td whitespace-nowrap">{dateFmt(e.createdAt)}</td>
                    <td className="a-td"><Badge kind={e.status}>{label(e.status)}</Badge></td>
                    <td className="a-td"><MailBadge item={e} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pager data={list.data} page={page} setPage={setPage} />
      </div>

      <Modal open={!!sel} onClose={() => setSel(null)} title={sel ? `Enquiry ${sel.reference}` : ''} wide>
        {sel && (
          <div className="space-y-5 text-sm">
            <div className="grid gap-3 sm:grid-cols-2">
              {[['Name', sel.name], ['Phone', sel.phone], ['Email', sel.email], ['For', sel.itemName], ['Quantity', sel.quantity], ['Property location', sel.propertyLocation], ['Property type', sel.propertyType], ['Area', sel.area], ['Budget', sel.budget], ['Submitted', dateFmt(sel.createdAt)], ['Privacy policy accepted', sel.consentAt ? dateFmt(sel.consentAt) : '']]
                .filter(([, v]) => v).map(([k, v]) => <div key={k}><p className="text-xs text-stone-500">{k}</p><p>{v}</p></div>)}
            </div>
            {sel.message && <div><p className="text-xs text-stone-500">Message</p><p className="whitespace-pre-line">{sel.message}</p></div>}
            <div className="flex flex-wrap gap-2">
              <a className="a-btn-ghost" href={`tel:${sel.phone}`}><Phone size={16} /> Call</a>
              {sel.email && <a className="a-btn-ghost" href={`mailto:${sel.email}`}><Mail size={16} /> Email</a>}
              <a className="a-btn-ghost" target="_blank" rel="noreferrer" href={waLink(sel.phone.replace(/^0+/, ''), `Hello ${sel.name}, regarding your enquiry ${sel.reference}.`)}><MessageCircle size={16} /> WhatsApp</a>
            </div>
            <EmailPanel collection="enquiries" item={sel} onUpdated={(it) => { setSel(it); list.reload(); refreshNotifications(); }} />
            <FormRow label="Status">
              <select className="a-input" value={sel.status} disabled={busy} onChange={(e) => patch({ status: e.target.value })}>{STATUSES.map((s) => <option key={s} value={s}>{label(s)}</option>)}</select>
            </FormRow>
            <div>
              <p className="mb-1 font-medium text-stone-700">Private notes</p>
              {sel.notes?.length ? <ul className="mb-3 space-y-2">{sel.notes.map((n, i) => <li key={i} className="rounded-lg bg-stone-50 p-3"><p className="whitespace-pre-line">{n.text}</p><p className="mt-1 text-xs text-stone-500">{n.by} · {dateFmt(n.at)}</p></li>)}</ul> : <p className="mb-3 text-stone-500">No notes yet.</p>}
              <textarea className="a-input" rows={2} placeholder="Add an internal note (never shown to the customer)" value={note} onChange={(e) => setNote(e.target.value)} />
              <button className="a-btn-primary mt-2" disabled={busy || !note.trim()} onClick={() => patch({ note })}>Add note</button>
            </div>
            <div className="border-t border-stone-200 pt-4"><button className="a-btn-ghost text-red-700" onClick={() => setDel(sel)}><Trash2 size={16} /> Delete enquiry</button></div>
          </div>
        )}
      </Modal>
      <ConfirmDialog open={!!del} busy={busy} onClose={() => setDel(null)} onConfirm={remove} text="Delete this enquiry permanently? This cannot be undone." />
    </>
  );
}

/* ---------- Contact messages ---------- */
export function Messages() {
  const toast = useToast();
  const [archived, setArchived] = useState(false);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const q = useDebounced(search);
  const list = useFetch(() => admin.get(`/messages${qs({ page, search: q, archived: archived ? 'true' : '' })}`), [page, q, archived]);
  const [open, setOpen] = useState(null);
  const [del, setDel] = useState(null);
  const [note, setNote] = useState('');
  const act = async (m, body) => { try { await admin.patch(`/messages/${m._id}`, body); list.reload(); refreshNotifications(); } catch (e) { toast(e.message, 'error'); } };
  const update = async (m, body) => { try { const d = await admin.patch(`/messages/${m._id}`, body); setOpen(d.item); list.reload(); refreshNotifications(); } catch (e) { toast(e.message, 'error'); } };
  const view = (m) => { setOpen(m); setNote(''); if (!m.isRead) act(m, { isRead: true }); };
  const remove = async () => { try { await admin.del(`/messages/${del._id}`); toast('Deleted'); setDel(null); setOpen(null); list.reload(); } catch (e) { toast(e.message, 'error'); } };
  const items = list.data?.items || [];
  return (
    <>
      <PageTitle title="Contact messages"><button className="a-btn-ghost" onClick={() => { setArchived(!archived); setPage(1); }}><Archive size={16} /> {archived ? 'Show inbox' : 'Show archived'}</button></PageTitle>
      <div className="a-card overflow-hidden">
        <div className="border-b border-stone-200 p-3"><input className="a-input" placeholder="Search name, email, phone, reference" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} aria-label="Search" /></div>
        {list.loading ? <Loading /> : list.error ? <Failed e={list.error} retry={list.reload} /> : !items.length ? <p className="p-12 text-center text-sm text-stone-500">{archived ? 'No archived messages.' : 'No messages yet.'}</p> : items.map((m) => (
          <button key={m._id} onClick={() => view(m)} className="flex w-full items-start justify-between gap-3 border-b border-stone-100 p-4 text-left text-sm last:border-0 hover:bg-stone-50">
            <span className="min-w-0"><span className={m.isRead ? '' : 'font-semibold'}>{m.name}</span>{m.subject && <span className="text-stone-500"> · {m.subject}</span>}<br /><span className="line-clamp-1 text-stone-500">{m.message}</span></span>
            <span className="flex shrink-0 flex-col items-end gap-1 text-xs text-stone-500">{dateFmt(m.createdAt)}{!m.isRead && <Badge kind="NEW">Unread</Badge>}<MailBadge item={m} /></span>
          </button>
        ))}
        <Pager data={list.data} page={page} setPage={setPage} />
      </div>
      <Modal open={!!open} onClose={() => setOpen(null)} title={open?.subject || `Message from ${open?.name || ''}`} wide>
        {open && (
          <div className="space-y-4 text-sm">
            <div className="grid gap-3 sm:grid-cols-2">
              {[['Reference', open.reference], ['Name', open.name], ['Email', open.email], ['Phone', open.phone], ['Received', dateFmt(open.createdAt)], ['Privacy policy accepted', open.consentAt ? dateFmt(open.consentAt) : '']]
                .filter(([, v]) => v).map(([k, v]) => <div key={k}><p className="text-xs text-stone-500">{k}</p><p className="break-all">{v}</p></div>)}
            </div>
            <div><p className="text-xs text-stone-500">Message</p><p className="whitespace-pre-line">{open.message}</p></div>
            <div className="flex flex-wrap gap-2">
              {open.phone && <a className="a-btn-ghost" href={`tel:${open.phone}`}><Phone size={16} /> Call</a>}
              {open.phone && <a className="a-btn-ghost" target="_blank" rel="noreferrer" href={waLink(open.phone.replace(/^0+/, ''), `Hello ${open.name}, regarding your message ${open.reference || ''}.`)}><MessageCircle size={16} /> WhatsApp</a>}
            </div>
            <EmailPanel collection="messages" item={open} onUpdated={(it) => { setOpen(it); list.reload(); }} />
            <FormRow label="Status">
              <select className="a-input" value={open.status || 'NEW'} onChange={(e) => update(open, { status: e.target.value })}>{STATUSES.map((s) => <option key={s} value={s}>{label(s)}</option>)}</select>
            </FormRow>
            <div>
              <p className="mb-1 font-medium text-stone-700">Private notes</p>
              {open.notes?.length ? <ul className="mb-3 space-y-2">{open.notes.map((n, i) => <li key={i} className="rounded-lg bg-stone-50 p-3"><p className="whitespace-pre-line">{n.text}</p><p className="mt-1 text-xs text-stone-500">{n.by} · {dateFmt(n.at)}</p></li>)}</ul> : <p className="mb-3 text-stone-500">No notes yet.</p>}
              <textarea className="a-input" rows={2} placeholder="Add an internal note (never shown to the customer)" value={note} onChange={(e) => setNote(e.target.value)} />
              <button className="a-btn-primary mt-2" disabled={!note.trim()} onClick={() => update(open, { note }).then(() => setNote(''))}>Add note</button>
            </div>
            <div className="flex flex-wrap gap-2 border-t border-stone-200 pt-4">
              <button className="a-btn-ghost" onClick={() => { act(open, { isRead: !open.isRead }); setOpen(null); }}><Eye size={16} /> Mark {open.isRead ? 'unread' : 'read'}</button>
              <button className="a-btn-ghost" onClick={() => { act(open, { isArchived: !open.isArchived }); setOpen(null); }}><Archive size={16} /> {open.isArchived ? 'Unarchive' : 'Archive'}</button>
              <button className="a-btn-ghost text-red-700" onClick={() => setDel(open)}><Trash2 size={16} /> Delete</button>
            </div>
          </div>
        )}
      </Modal>
      <ConfirmDialog open={!!del} onClose={() => setDel(null)} onConfirm={remove} text="Delete this message permanently?" />
    </>
  );
}

/* ---------- Customers: everyone who has enquired or written, grouped by email / phone ---------- */
export function Customers() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const q = useDebounced(search);
  const list = useFetch(() => admin.get(`/customers${qs({ page, search: q })}`), [page, q]);
  const [sel, setSel] = useState(null);
  const items = list.data?.items || [];
  return (
    <>
      <PageTitle title="Customers" sub="Everyone who has sent an enquiry or a message, grouped by email or phone." />
      <div className="a-card overflow-hidden">
        <div className="border-b border-stone-200 p-3"><input className="a-input" placeholder="Search name, email or phone" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} aria-label="Search" /></div>
        {list.loading ? <Loading /> : list.error ? <Failed e={list.error} retry={list.reload} /> : !items.length ? <p className="p-12 text-center text-sm text-stone-500">No customers yet. They appear here after the first enquiry or message.</p> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px]">
              <thead className="bg-stone-50"><tr>{['Customer', 'Contact', 'Enquiries', 'Messages', 'Last activity'].map((h) => <th key={h} className="a-th">{h}</th>)}</tr></thead>
              <tbody className="divide-y divide-stone-100">
                {items.map((c) => (
                  <tr key={c.key} className="cursor-pointer hover:bg-stone-50" onClick={() => setSel(c)}>
                    <td className="a-td font-medium">{c.name}</td>
                    <td className="a-td"><p>{c.email || '—'}</p><p className="text-xs text-stone-500">{c.phone}</p></td>
                    <td className="a-td">{c.enquiries}</td><td className="a-td">{c.messages}</td><td className="a-td whitespace-nowrap">{dateFmt(c.lastAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pager data={list.data} page={page} setPage={setPage} />
      </div>
      <Modal open={!!sel} onClose={() => setSel(null)} title={sel?.name || ''} wide>
        {sel && (
          <div className="space-y-4 text-sm">
            <div className="flex flex-wrap gap-2">
              {sel.phone && <a className="a-btn-ghost" href={`tel:${sel.phone}`}><Phone size={16} /> Call</a>}
              {sel.phone && <a className="a-btn-ghost" target="_blank" rel="noreferrer" href={waLink(sel.phone.replace(/^0+/, ''), `Hello ${sel.name},`)}><MessageCircle size={16} /> WhatsApp</a>}
              {sel.email && <a className="a-btn-ghost" href={`mailto:${sel.email}`}><Mail size={16} /> Email</a>}
            </div>
            <p className="text-stone-500">{sel.email}{sel.email && sel.phone ? ' · ' : ''}{sel.phone}</p>
            <p className="font-medium text-stone-700">History</p>
            <ul className="divide-y divide-stone-100 rounded-lg border border-stone-200">
              {sel.items.map((it) => (
                <li key={it.id}>
                  <Link to={it.kind === 'enquiry' ? '/admin/enquiries' : '/admin/messages'} className="flex flex-wrap items-center justify-between gap-2 p-3 hover:bg-stone-50">
                    <span><span className="font-mono text-xs text-stone-500">{it.reference || it.kind}</span> · {it.label}</span>
                    <span className="flex items-center gap-2 text-xs text-stone-500">{dateFmt(it.createdAt)}<Badge kind={it.status}>{label(it.status || 'NEW')}</Badge></span>
                  </Link>
                </li>
              ))}
            </ul>
            <p className="text-xs text-stone-500">Open Enquiries or Contact Messages and search the reference to reply or change the status.</p>
          </div>
        )}
      </Modal>
    </>
  );
}

/* ---------- Media library ---------- */
const FOLDERS = [['', 'All folders'], ['branding', 'Branding'], ['shattered-glass-art', 'Shattered Glass Art'], ['handlooms-handicrafts', 'Handlooms & Handicrafts'], ['interiors', 'Interiors'], ['gallery', 'Gallery'], ['services', 'Services']];

export function Media() {
  const toast = useToast();
  const ref = useRef(null);
  const [folder, setFolder] = useState('');
  const [upFolder, setUpFolder] = useState('gallery');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const q = useDebounced(search);
  const list = useFetch(() => admin.get(`/media${qs({ folder, search: q, page })}`), [folder, q, page]);
  const [busy, setBusy] = useState(false);
  const [sel, setSel] = useState(null);
  const [del, setDel] = useState(null);

  const upload = async (files) => {
    if (!files.length) return;
    setBusy(true);
    try { await admin.upload(files, upFolder); toast(`${files.length} file(s) uploaded`); list.reload(); } catch (e) { toast(e.message, 'error'); }
    setBusy(false);
  };
  const copy = async (url) => { try { await navigator.clipboard.writeText(url); toast('URL copied'); } catch { toast('Copy failed', 'error'); } };
  const remove = async () => { try { await admin.del(`/media/${del._id}`); toast('Deleted'); setDel(null); setSel(null); list.reload(); } catch (e) { toast(e.message, 'error'); setDel(null); } };
  const items = list.data?.items || [];
  return (
    <>
      <PageTitle title="Media library" sub="JPG, PNG, WebP, GIF, MP4 or WebM up to 25 MB.">
        <select className="a-input !w-auto" value={upFolder} onChange={(e) => setUpFolder(e.target.value)} aria-label="Upload to folder">{FOLDERS.slice(1).map(([v, l]) => <option key={v} value={v}>Upload to: {l}</option>)}</select>
        <button className="a-btn-primary" disabled={busy} onClick={() => ref.current.click()}>{busy ? <Spinner className="h-4 w-4" /> : <Upload size={16} />} Upload files</button>
        <input ref={ref} type="file" multiple hidden accept="image/*,video/mp4,video/webm" onChange={(e) => { upload([...e.target.files]); e.target.value = ''; }} />
      </PageTitle>
      <div className="a-card">
        <div className="grid gap-2 border-b border-stone-200 p-3 sm:grid-cols-2">
          <input className="a-input" placeholder="Search by file name" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} aria-label="Search" />
          <select className="a-input" value={folder} onChange={(e) => { setFolder(e.target.value); setPage(1); }} aria-label="Folder">{FOLDERS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
        </div>
        {list.loading ? <Loading /> : list.error ? <Failed e={list.error} retry={list.reload} /> : !items.length ? <p className="p-12 text-center text-sm text-stone-500">No files yet. Upload your first photograph.</p> : (
          <div className="grid grid-cols-2 gap-3 p-3 sm:grid-cols-3 lg:grid-cols-5">
            {items.map((m) => (
              <button key={m._id} onClick={() => setSel(m)} className="overflow-hidden rounded-lg border border-stone-200 text-left hover:border-gold">
                {m.mimeType?.startsWith('video') ? <div className="grid aspect-square place-items-center bg-stone-800 text-sm text-white">Video</div> : <img src={m.url} alt={m.alt || m.filename} loading="lazy" className="aspect-square w-full object-cover" />}
                <p className="truncate p-2 text-xs">{m.filename}</p>
              </button>
            ))}
          </div>
        )}
        <Pager data={list.data} page={page} setPage={setPage} />
      </div>
      <Modal open={!!sel} onClose={() => setSel(null)} title="File details">
        {sel && (
          <div className="space-y-4 text-sm">
            {sel.mimeType?.startsWith('video') ? <video src={sel.url} controls className="w-full rounded" /> : <img src={sel.url} alt="" className="max-h-72 w-full rounded object-contain" />}
            <dl className="grid grid-cols-3 gap-2"><dt className="text-stone-500">Name</dt><dd className="col-span-2 break-all">{sel.filename}</dd><dt className="text-stone-500">Type</dt><dd className="col-span-2">{sel.mimeType}</dd><dt className="text-stone-500">Size</dt><dd className="col-span-2">{(sel.size / 1024).toFixed(0)} KB</dd><dt className="text-stone-500">Uploaded</dt><dd className="col-span-2">{dateFmt(sel.createdAt)}</dd></dl>
            <input className="a-input" readOnly value={sel.url} onFocus={(e) => e.target.select()} aria-label="File URL" />
            <div className="flex gap-2"><button className="a-btn-ghost" onClick={() => copy(sel.url)}><Copy size={16} /> Copy URL</button><button className="a-btn-ghost text-red-700" onClick={() => setDel(sel)}><Trash2 size={16} /> Delete</button></div>
          </div>
        )}
      </Modal>
      <ConfirmDialog open={!!del} onClose={() => setDel(null)} onConfirm={remove} text="Delete this file? Files that are used by a product, project, gallery item or page cannot be deleted." />
    </>
  );
}
