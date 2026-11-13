import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Languages } from 'lucide-react';
import { cx } from '../utils';

/* "A/अ" button in the header: the site is written in English; one tap shows it in Hindi (free Google Translate website widget).
   Google's script is only loaded when a visitor taps the button (or already chose Hindi), never otherwise. */
const readCookie = () => /(?:^|;\s*)googtrans=\/en\/hi/.test(document.cookie);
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
      new window.google.translate.TranslateElement({ pageLanguage: 'en', includedLanguages: 'hi,en', autoDisplay: false }, 'gt-element');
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
  const { pathname } = useLocation();
  const first = useRef(true);

  // Google's own mechanism: the "googtrans" cookie tells the widget to translate when it starts.
  // So: tap -> set cookie -> reload -> the widget loads and translates. Tap again -> clear cookie -> reload.
  useEffect(() => {
    if (readCookie()) { setOn(true); loadGoogle().catch(() => {}); }
  }, []);

  // Google rewrites the page's text, so a fresh page load is the clean way to show the next page in Hindi
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    if (readCookie()) window.location.reload();
  }, [pathname]);

  const toggle = () => {
    if (on) { clearCookie(); window.location.reload(); return; }
    const v = '/en/hi';
    document.cookie = `googtrans=${v};path=/`;
    document.cookie = `googtrans=${v};path=/;domain=${location.hostname}`;
    window.location.reload();
  };

  return (
    <div className={cx('flex shrink-0 items-center', className)} translate="no">
      {/* Google's widget mounts here; it is kept off-screen (its own dropdown is not used) */}
      <div id="gt-element" aria-hidden="true" style={{ position: 'absolute', left: '-9999px', width: 1, height: 1, overflow: 'hidden' }} />
      <button type="button" onClick={toggle} aria-pressed={on}
        aria-label={on ? 'Show this page in English' : 'हिंदी में पढ़ें (Read this page in Hindi)'}
        className="inline-flex min-h-[44px] items-center gap-2 border border-antique/60 px-3 text-sm font-extrabold tracking-wide text-canvas transition-colors hover:bg-antique hover:text-choc">
        <Languages size={16} aria-hidden="true" /> A/अ
        <span className="hidden text-xs font-semibold sm:inline">{on ? 'English' : 'हिंदी'}</span>
      </button>
    </div>
  );
}
