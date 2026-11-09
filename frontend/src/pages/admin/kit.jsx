import { useRef, useState } from 'react';
import { ArrowUp, ArrowDown, Trash2, Upload, Plus, X, Eye, EyeOff } from 'lucide-react';
import { admin } from '../../services/api';
import { useToast } from '../../context';
import { Modal, Spinner } from '../../components/ui';
import { cx } from '../../utils';

export function PageTitle({ title, sub, children }) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div><h1 className="font-serif text-2xl md:text-3xl">{title}</h1>{sub && <p className="mt-1 text-sm text-stone-500">{sub}</p>}</div>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

export function ConfirmDialog({ open, title = 'Are you sure?', text, confirmText = 'Delete', busy, onConfirm, onClose }) {
  return (
    <Modal open={open} onClose={onClose} title={title}>
      <p className="text-sm text-stone-600">{text}</p>
      <div className="mt-6 flex justify-end gap-2">
        <button className="a-btn-ghost" onClick={onClose}>Cancel</button>
        <button className="a-btn-danger" disabled={busy} onClick={onConfirm}>{busy ? 'Working…' : confirmText}</button>
      </div>
    </Modal>
  );
}

export function Pager({ data, page, setPage }) {
  if (!data || data.pages <= 1) return null;
  return (
    <div className="flex items-center justify-between border-t border-stone-200 px-4 py-3 text-sm">
      <span className="text-stone-500">{data.total} total</span>
      <div className="flex items-center gap-2">
        <button className="a-btn-ghost" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
        <span>{page} / {data.pages}</span>
        <button className="a-btn-ghost" disabled={page >= data.pages} onClick={() => setPage(page + 1)}>Next</button>
      </div>
    </div>
  );
}

const TONE = {
  NEW: 'bg-blue-100 text-blue-800', CONTACTED: 'bg-amber-100 text-amber-800', IN_DISCUSSION: 'bg-violet-100 text-violet-800',
  CONVERTED: 'bg-emerald-100 text-emerald-800', CLOSED: 'bg-stone-200 text-stone-700', on: 'bg-emerald-100 text-emerald-800', off: 'bg-stone-200 text-stone-700',
  SENT: 'bg-emerald-100 text-emerald-800', FAILED: 'bg-red-100 text-red-800', SKIPPED: 'bg-stone-200 text-stone-700',
};
export const Badge = ({ kind, children }) => <span className={cx('inline-block rounded-full px-2.5 py-0.5 text-xs font-medium', TONE[kind])}>{children}</span>;

export const ActiveBadge = ({ on }) => <Badge kind={on ? 'on' : 'off'}>{on ? 'Active' : 'Hidden'}</Badge>;

export function FormRow({ label, hint, children }) {
  return (
    <div>
      <label className="mb-1 block text-sm font-medium text-stone-700">{label}</label>
      {children}
      {hint && <p className="mt-1 text-xs text-stone-500">{hint}</p>}
    </div>
  );
}

/** Password field with a show/hide toggle (works with the keyboard and screen readers). */
export function PasswordInput({ value, onChange, autoComplete = 'current-password', required, id, placeholder }) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input id={id} className="a-input pr-11" type={show ? 'text' : 'password'} autoComplete={autoComplete} required={required}
        placeholder={placeholder} value={value} onChange={onChange} />
      <button type="button" onClick={() => setShow((s) => !s)} aria-pressed={show} aria-label={show ? 'Hide password' : 'Show password'}
        className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-r-lg text-stone-500 hover:text-charcoal">
        {show ? <EyeOff size={18} /> : <Eye size={18} />}
      </button>
    </div>
  );
}

export function Check({ label, checked, onChange }) {
  return (
    <label className="flex min-h-[40px] cursor-pointer items-center gap-2 text-sm">
      <input type="checkbox" checked={!!checked} onChange={(e) => onChange(e.target.checked)} className="h-4 w-4 rounded border-stone-300 text-gold focus:ring-gold" />
      {label}
    </label>
  );
}

/* ---------- uploads ---------- */
function useUploader(folder, onDone) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const run = async (files) => {
    if (!files?.length) return;
    setBusy(true);
    try {
      const res = await admin.upload(files, folder);
      onDone(res.items);
    } catch (e) { toast(e.message, 'error'); }
    setBusy(false);
  };
  return { busy, run };
}

export function ImageField({ value, onChange, folder, label = 'Image' }) {
  const ref = useRef(null);
  const up = useUploader(folder, (items) => onChange(items[0].url));
  return (
    <div>
      <div className="flex items-center gap-3">
        {value ? <img src={value} alt="" className="h-20 w-20 rounded-lg border border-stone-200 object-cover" /> : <div className="grid h-20 w-20 place-items-center rounded-lg border border-dashed border-stone-300 text-xs text-stone-400">None</div>}
        <div className="flex flex-col gap-2 sm:flex-row">
          <button type="button" className="a-btn-ghost" onClick={() => ref.current.click()} disabled={up.busy}>{up.busy ? <Spinner className="h-4 w-4" /> : <Upload size={16} />} {value ? 'Replace' : `Upload ${label.toLowerCase()}`}</button>
          {value && <button type="button" className="a-btn-ghost" onClick={() => onChange('')}><X size={16} /> Remove</button>}
        </div>
        <input ref={ref} type="file" accept="image/*" hidden onChange={(e) => { up.run(e.target.files); e.target.value = ''; }} />
      </div>
    </div>
  );
}

export function ImagesField({ value = [], onChange, folder }) {
  const ref = useRef(null);
  const up = useUploader(folder, (items) => onChange([...value, ...items.map((m) => ({ url: m.url, alt: '', mediaId: m._id }))]));
  const move = (i, d) => {
    const j = i + d;
    if (j < 0 || j >= value.length) return;
    const next = [...value];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };
  return (
    <div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {value.map((im, i) => (
          <div key={im.url + i} className="rounded-lg border border-stone-200 p-2">
            <img src={im.url} alt="" className="aspect-square w-full rounded object-cover" />
            <input className="a-input mt-2 !min-h-[34px] text-xs" placeholder="Alt text" value={im.alt || ''} onChange={(e) => onChange(value.map((x, k) => (k === i ? { ...x, alt: e.target.value } : x)))} />
            <div className="mt-2 flex justify-between">
              <span className="text-xs text-stone-500">{i === 0 ? 'Cover' : `#${i + 1}`}</span>
              <span className="flex gap-1">
                <button type="button" aria-label="Move earlier" className="grid h-8 w-8 place-items-center rounded hover:bg-stone-100" onClick={() => move(i, -1)}><ArrowUp size={14} /></button>
                <button type="button" aria-label="Move later" className="grid h-8 w-8 place-items-center rounded hover:bg-stone-100" onClick={() => move(i, 1)}><ArrowDown size={14} /></button>
                <button type="button" aria-label="Remove image" className="grid h-8 w-8 place-items-center rounded text-red-700 hover:bg-red-50" onClick={() => onChange(value.filter((_, k) => k !== i))}><Trash2 size={14} /></button>
              </span>
            </div>
          </div>
        ))}
        <button type="button" onClick={() => ref.current.click()} disabled={up.busy} className="grid aspect-square min-h-[120px] place-items-center rounded-lg border border-dashed border-stone-300 text-sm text-stone-500 hover:border-gold hover:text-gold">
          {up.busy ? <Spinner /> : <span className="flex flex-col items-center gap-1"><Plus /> Add images</span>}
        </button>
      </div>
      <input ref={ref} type="file" accept="image/*" multiple hidden onChange={(e) => { up.run(e.target.files); e.target.value = ''; }} />
    </div>
  );
}

/* ---------- list-like inputs ---------- */
export function TagsField({ value = [], onChange, placeholder = 'Type and press Enter' }) {
  const [t, setT] = useState('');
  const add = () => { const v = t.trim(); if (v && !value.includes(v)) onChange([...value, v]); setT(''); };
  return (
    <div>
      <div className="mb-2 flex flex-wrap gap-2">
        {value.map((v) => (
          <span key={v} className="inline-flex items-center gap-1 rounded-full bg-stone-100 px-3 py-1 text-sm">{v}
            <button type="button" aria-label={`Remove ${v}`} onClick={() => onChange(value.filter((x) => x !== v))}><X size={14} /></button></span>
        ))}
      </div>
      <input className="a-input" value={t} placeholder={placeholder} onChange={(e) => setT(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); add(); } }} onBlur={add} />
    </div>
  );
}

export function PairsField({ value = [], onChange, a = 'label', b = 'value', aLabel, bLabel }) {
  return (
    <div className="space-y-2">
      {value.map((row, i) => (
        <div key={i} className="flex gap-2">
          <input className="a-input" placeholder={aLabel} value={row[a] || ''} onChange={(e) => onChange(value.map((r, k) => (k === i ? { ...r, [a]: e.target.value } : r)))} />
          <input className="a-input" placeholder={bLabel} value={Array.isArray(row[b]) ? row[b].join(', ') : row[b] || ''}
            onChange={(e) => onChange(value.map((r, k) => (k === i ? { ...r, [b]: b === 'options' ? e.target.value.split(',').map((s) => s.trim()).filter(Boolean) : e.target.value } : r)))} />
          <button type="button" className="a-btn-ghost !px-3" aria-label="Remove row" onClick={() => onChange(value.filter((_, k) => k !== i))}><Trash2 size={16} /></button>
        </div>
      ))}
      <button type="button" className="a-btn-ghost" onClick={() => onChange([...value, { [a]: '', [b]: b === 'options' ? [] : '' }])}><Plus size={16} /> Add row</button>
    </div>
  );
}
