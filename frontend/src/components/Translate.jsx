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

export default function TranslateToggle({ className }) {
  const [on, setOn] = useState(false);

  // Google's own mechanism: the "googtrans" cookie tells the widget to translate when it starts.
  // So: tap -> set cookie -> reload -> the widget loads and translates. Tap again -> clear cookie -> reload.
  useEffect(() => {
    if (readCookie()) { setOn(true); loadGoogle().catch(() => {}); }
    // leaving a translated page: reload so the next page is clean (Google has rewritten this page's text)
    return () => { if (document.documentElement.classList.contains('translated-ltr') || readCookie()) { clearCookie(); setTimeout(() => window.location.reload(), 0); } };
  }, []);

  const toggle = () => {
    if (on) { clearCookie(); window.location.reload(); return; }
    const v = '/hi/en';
    document.cookie = `googtrans=${v};path=/`;
    document.cookie = `googtrans=${v};path=/;domain=${location.hostname}`;
    window.location.reload();
  };

  return (
    <div className={cx('flex flex-wrap items-center justify-end gap-3', className)} translate="no">
      {/* Google's widget mounts here; it is kept off-screen (its own dropdown is not used) */}
      <div id="gt-element" aria-hidden="true" style={{ position: 'absolute', left: '-9999px', width: 1, height: 1, overflow: 'hidden' }} />
      <button type="button" onClick={toggle} aria-pressed={on}
        aria-label={on ? 'मूल हिंदी में पढ़ें (Read in original Hindi)' : 'Translate this page to English (अंग्रेज़ी में पढ़ें)'}
        className="inline-flex min-h-[44px] items-center gap-2 border border-choc/40 bg-canvas px-4 text-sm font-extrabold tracking-wide text-choc transition-colors hover:bg-choc hover:text-canvas">
        <Languages size={16} aria-hidden="true" /> A/अ
        <span className="text-xs font-semibold">{on ? 'हिंदी (मूल)' : 'English'}</span>
      </button>
    </div>
  );
}
