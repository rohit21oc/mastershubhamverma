import { useEffect, useRef } from 'react';

const SITE_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY;
let scriptPromise;
const loadScript = () => {
  if (!scriptPromise) {
    scriptPromise = new Promise((resolve) => {
      const s = document.createElement('script');
      s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      s.async = true;
      s.onload = resolve;
      document.head.appendChild(s);
    });
  }
  return scriptPromise;
};

// Renders nothing unless VITE_TURNSTILE_SITE_KEY is configured.
export default function Turnstile({ onToken }) {
  const ref = useRef(null);
  useEffect(() => {
    if (!SITE_KEY) return undefined;
    let id;
    loadScript().then(() => {
      if (ref.current && window.turnstile) id = window.turnstile.render(ref.current, { sitekey: SITE_KEY, callback: onToken });
    });
    return () => { if (id != null && window.turnstile) window.turnstile.remove(id); };
  }, [onToken]);
  return SITE_KEY ? <div ref={ref} /> : null;
}
