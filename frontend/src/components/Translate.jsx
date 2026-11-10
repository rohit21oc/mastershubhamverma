import { useEffect, useState } from 'react';
import { Languages } from 'lucide-react';
import { cx } from '../utils';

/* "A/अ" button: translates the page Hindi <-> English with the free Google Translate website widget.
   Google's script is only loaded when a visitor taps the button (or already chose to translate), never otherwise. */
const readCookie = () => /(?:^|;\s*)googtrans=\/[a-z-]+\/en/.test(document.cookie);
const clearCookie = () => {
  const past = 'expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/';
  document.cookie = `googtrans=;${past}`;
  document.cookie = `googtrans=;${past};domain=${location.hostname}`;
};
let loading;
function loadGoogle() {
  if (loading) return loading;
  loading = new Promise((resolve, reject) => {
    // Google rewrites text nodes; keep React from throwing when it later removes or moves nodes Google has wrapped.
    const rc = Node.prototype.removeChild;
    Node.prototype.removeChild = function (child) { if (child.parentNode !== this) return child; return rc.call(this, child); };
    const ib = Node.prototype.insertBefore;
    Node.prototype.insertBefore = function (n, ref) { if (ref && ref.parentNode !== this) return n; return ib.call(this, n, ref); };
    window.__gtInit = () => {
      new window.google.translate.TranslateElement({ pageLanguage: 'hi', includedLanguages: 'en,hi', autoDisplay: false }, 'gt-element');
      resolve();
    };
    const s = document.createElement('script');
    s.src = 'https://translate.google.com/translate_a/element.js?cb=__gtInit';
    s.async = true;
    s.onerror = () => { loading = null; reject(new Error('Translate failed to load')); };
    document.head.appendChild(s);
  });
  return loading;
}
const waitFor = (fn, ms = 6000) => new Promise((res, rej) => { const t0 = Date.now(); const id = setInterval(() => { const v = fn(); if (v) { clearInterval(id); res(v); } else if (Date.now() - t0 > ms) { clearInterval(id); rej(new Error('timeout')); } }, 150); });

export default function TranslateToggle({ className }) {
  const [on, setOn] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  // a visitor who translated earlier on this page keeps the choice after a reload
  useEffect(() => {
    if (readCookie()) { setOn(true); loadGoogle().catch(() => {}); }
    // leaving a translated page: reload so the next page is clean (Google has rewritten this page's text)
    return () => { if (document.documentElement.classList.contains('translated-ltr') || readCookie()) { clearCookie(); setTimeout(() => window.location.reload(), 0); } };
  }, []);

  const toggle = async () => {
    setErr('');
    if (on) { clearCookie(); window.location.reload(); return; }
    setBusy(true);
    try {
      await loadGoogle();
      const sel = await waitFor(() => document.querySelector('select.goog-te-combo'));
      sel.value = 'en';
      sel.dispatchEvent(new Event('change'));
      setOn(true);
    } catch {
      setErr('Translation is not available right now. Please try again.');
    } finally { setBusy(false); }
  };

  return (
    <div className={cx('flex flex-wrap items-center justify-end gap-3', className)} translate="no">
      <div id="gt-element" aria-hidden="true" />
      {err && <span role="alert" className="text-sm text-terra">{err}</span>}
      <button type="button" onClick={toggle} disabled={busy} aria-pressed={on}
        aria-label={on ? 'मूल हिंदी में पढ़ें (Read in original Hindi)' : 'Translate this page to English (अंग्रेज़ी में पढ़ें)'}
        className="inline-flex min-h-[44px] items-center gap-2 border border-choc/40 bg-canvas px-4 text-sm font-extrabold tracking-wide text-choc transition-colors hover:bg-choc hover:text-canvas disabled:opacity-60">
        <Languages size={16} aria-hidden="true" /> A/अ
        <span className="text-xs font-semibold">{busy ? '…' : on ? 'हिंदी (मूल)' : 'English'}</span>
      </button>
    </div>
  );
}
