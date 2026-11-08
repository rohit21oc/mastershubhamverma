import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { CheckCircle2, AlertCircle } from 'lucide-react';
import { api, request, setToken, restoreSession } from '../services/api';

/* ---------- public site settings ---------- */
const SettingsCtx = createContext({ settings: {}, loading: true });
export const useSettings = () => useContext(SettingsCtx);

export function SettingsProvider({ children }) {
  const [state, setState] = useState({ settings: {}, loading: true });
  useEffect(() => {
    api.get('/settings/public')
      .then((d) => setState({ settings: d.settings || {}, loading: false }))
      .catch(() => setState({ settings: {}, loading: false }));
  }, []);
  return <SettingsCtx.Provider value={state}>{children}</SettingsCtx.Provider>;
}

/* ---------- toasts ---------- */
const ToastCtx = createContext(() => {});
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }) {
  const [items, setItems] = useState([]);
  const push = useCallback((message, type = 'success') => {
    const id = Math.random().toString(36).slice(2);
    setItems((l) => [...l, { id, message, type }]);
    setTimeout(() => setItems((l) => l.filter((t) => t.id !== id)), 4000);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="fixed bottom-4 right-4 z-[100] flex max-w-[calc(100vw-2rem)] flex-col gap-2" role="status" aria-live="polite">
        {items.map((t) => (
          <div key={t.id} className="flex items-center gap-2 rounded-lg bg-charcoal px-4 py-3 text-sm text-white shadow-lg">
            {t.type === 'error' ? <AlertCircle size={18} className="shrink-0 text-red-300" /> : <CheckCircle2 size={18} className="shrink-0 text-emerald-300" />}
            {t.message}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

/* ---------- admin auth ---------- */
const AuthCtx = createContext(null);
export const useAuth = () => useContext(AuthCtx);

export function AuthProvider({ children }) {
  const [admin, setAdmin] = useState(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    restoreSession().then((d) => { if (d) setAdmin(d.admin); }).finally(() => setReady(true));
    const onLogout = () => { setToken(null); setAdmin(null); };
    window.addEventListener('msv:logout', onLogout);
    return () => window.removeEventListener('msv:logout', onLogout);
  }, []);

  const login = async (email, password) => {
    const d = await request('/admin/auth/login', { method: 'POST', body: { email, password } });
    setToken(d.accessToken);
    setAdmin(d.admin);
  };
  const logout = async () => {
    try { await request('/admin/auth/logout', { method: 'POST' }); } catch { /* ignore */ }
    setToken(null);
    setAdmin(null);
  };
  return <AuthCtx.Provider value={{ admin, ready, login, logout }}>{children}</AuthCtx.Provider>;
}
