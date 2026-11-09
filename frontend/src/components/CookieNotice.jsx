import { Link } from 'react-router-dom';
import { useConsent } from '../context';

/** Small bottom notice. The site itself sets no tracking cookies; this only controls optional third-party content (Google Maps). */
export default function CookieNotice() {
  const { open, set, close, choice } = useConsent();
  if (!open) return null;
  return (
    <div role="dialog" aria-label="Cookie notice" className="fixed inset-x-3 bottom-3 z-[60] mx-auto max-w-3xl border border-choc/20 bg-canvas p-5 text-choc shadow-[0_0_0_1px_rgba(51,25,23,.05)] sm:bottom-5 sm:p-6">
      <p className="text-sm leading-relaxed">
        We use only the cookies this website needs to work. Embedded content such as Google Maps comes from Google and may set its own cookies, so it loads only if you allow it.
      </p>
      <div className="mt-1 flex flex-wrap gap-x-5">
        <Link to="/cookie-policy" className="tap text-xs underline" onClick={close}>Cookie Policy</Link>
        <Link to="/privacy-policy" className="tap text-xs underline" onClick={close}>Privacy Policy</Link>
      </div>
      <div className="mt-4 flex flex-wrap gap-3">
        <button type="button" onClick={() => set('all')} className="btn-dark !min-h-[44px]">Allow embedded content</button>
        <button type="button" onClick={() => set('essential')} className="btn-outline !min-h-[44px]">Only essential</button>
        {choice && <button type="button" onClick={close} className="tap px-3 text-xs font-extrabold uppercase tracking-[0.16em] underline">Close</button>}
      </div>
    </div>
  );
}
