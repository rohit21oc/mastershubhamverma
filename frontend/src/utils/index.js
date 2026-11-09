import { useEffect, useState } from 'react';
export { qs } from '../services/api';

export const waLink = (number, text = '') => {
  const n = String(number || '').replace(/[^0-9]/g, '');
  if (!n) return null;
  return `https://wa.me/${n}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
};

export const money = (n) => (n == null ? null : new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n));

export const dateFmt = (d) => (d ? new Date(d).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : '');

export const AVAIL = { IN_STOCK: 'In stock', MADE_TO_ORDER: 'Made to order', OUT_OF_STOCK: 'Currently unavailable' };

export const cx = (...a) => a.filter(Boolean).join(' ');

/** Fetch helper: { data, loading, error, reload } */
export function useFetch(fn, deps = []) {
  const [state, setState] = useState({ data: null, loading: true, error: null });
  const [tick, setTick] = useState(0);
  useEffect(() => {
    let alive = true;
    setState((s) => ({ ...s, loading: true, error: null }));
    fn()
      .then((data) => alive && setState({ data, loading: false, error: null }))
      .catch((error) => alive && setState({ data: null, loading: false, error }));
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick]);
  return { ...state, reload: () => setTick((t) => t + 1) };
}

export function useDebounced(value, ms = 350) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

/** Ask the admin layout to re-fetch the unread counters (bell icon and menu badges). */
export const refreshNotifications = () => window.dispatchEvent(new Event('admin:notifications'));
