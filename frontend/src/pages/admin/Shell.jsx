import { Suspense, useEffect, useState } from 'react';
import { Link, NavLink, Navigate, Outlet, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  LayoutDashboard, Home, Info, Package, Tags, Layers, FolderKanban, Images, FolderOpen, Inbox, Mail, HelpCircle, Phone, PanelTop, Search, UserCog, Menu, X, LogOut, ExternalLink, ShieldCheck, Hammer, MessageSquareQuote, Users, FileText,
} from 'lucide-react';
import { useAuth, useToast, useSettings } from '../../context';
import { api, request } from '../../services/api';
import { Spinner } from '../../components/ui';
import ErrorBoundary from '../../components/ErrorBoundary';
import { FormRow, PasswordInput } from './kit';

const NAV = [
  ['/admin/dashboard', 'Dashboard', LayoutDashboard], ['/admin/homepage', 'Homepage', Home], ['/admin/about', 'About Us', Info],
  ['/admin/products', 'Products', Package], ['/admin/categories', 'Categories', Tags], ['/admin/services', 'Services', Layers],
  ['/admin/projects', 'Projects', FolderKanban], ['/admin/gallery', 'Gallery', Images], ['/admin/media', 'Media Library', FolderOpen],
  ['/admin/artisans', 'Artisans', Hammer], ['/admin/testimonials', 'Testimonials', MessageSquareQuote],
  ['/admin/enquiries', 'Enquiries', Inbox], ['/admin/messages', 'Contact Messages', Mail], ['/admin/customers', 'Customers', Users], ['/admin/faq', 'FAQ', HelpCircle],
  ['/admin/contact-info', 'Contact Information', Phone], ['/admin/header-footer', 'Header & Footer', PanelTop], ['/admin/seo', 'SEO & Website Address', Search], ['/admin/policies', 'Privacy & Cookie Policy', FileText],
  ['/admin/account', 'Account Settings', UserCog],
];

export function AdminLayout() {
  const { admin, ready, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const loc = useLocation();
  // warm the other admin chunks so menu clicks open instantly
  useEffect(() => { const t = setTimeout(() => { import('./Ops.jsx'); import('./Resources.jsx'); import('./Content.jsx'); }, 300); return () => clearTimeout(t); }, []);
  useEffect(() => { setOpen(false); document.title = 'Admin | MasterShubhamVerma'; }, [loc.pathname]);
  useEffect(() => { // the admin area must never appear in Google
    const m = document.createElement('meta'); m.name = 'robots'; m.content = 'noindex, nofollow'; document.head.appendChild(m);
    return () => m.remove();
  }, []);
  if (!ready) return <div className="grid min-h-screen place-items-center bg-stone-50"><Spinner /></div>;
  if (!admin) return <Navigate to="/admin/login" replace state={{ from: loc.pathname }} />;

  const side = (
    <nav className="flex h-full flex-col" aria-label="Admin">
      <div className="px-5 py-5"><p className="font-serif text-lg text-white">MasterShubhamVerma</p><p className="text-xs text-white/50">Website manager</p></div>
      <div className="flex-1 overflow-y-auto px-3 pb-4">
        {NAV.map(([to, label, Icon]) => (
          <NavLink key={to} to={to} className={({ isActive }) => `mb-0.5 flex min-h-[40px] items-center gap-3 rounded-lg px-3 text-sm transition-colors ${isActive ? 'bg-white/10 text-gold' : 'text-white/75 hover:bg-white/5 hover:text-white'}`}>
            <Icon size={17} />{label}
          </NavLink>
        ))}
      </div>
    </nav>
  );

  return (
    <div className="min-h-screen bg-stone-50 text-charcoal">
      <aside className="fixed inset-y-0 left-0 hidden w-64 bg-charcoal lg:block">{side}</aside>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden" onClick={() => setOpen(false)}>
          <div className="absolute inset-0 bg-black/50" />
          <aside className="absolute inset-y-0 left-0 w-64 bg-charcoal" onClick={(e) => e.stopPropagation()}>{side}</aside>
        </div>
      )}
      <div className="lg:pl-64">
        <header className="sticky top-0 z-40 flex h-14 items-center justify-between border-b border-stone-200 bg-white px-4">
          <button className="grid h-10 w-10 place-items-center lg:hidden" onClick={() => setOpen(!open)} aria-label="Toggle menu">{open ? <X /> : <Menu />}</button>
          <span className="hidden text-sm text-stone-500 lg:block">Signed in as {admin.email}</span>
          <div className="flex items-center gap-2">
            <a href="/" target="_blank" rel="noreferrer" className="a-btn-ghost"><ExternalLink size={16} /><span className="hidden sm:inline">View site</span></a>
            <button className="a-btn-ghost" onClick={logout}><LogOut size={16} /><span className="hidden sm:inline">Sign out</span></button>
          </div>
        </header>
        <main className="mx-auto max-w-6xl p-4 md:p-8">
          <ErrorBoundary resetKey={loc.pathname}>
            <Suspense fallback={<div className="grid place-items-center py-24"><Spinner /></div>}><Outlet /></Suspense>
          </ErrorBoundary>
        </main>
      </div>
    </div>
  );
}

function AuthFrame({ title, subtitle, children }) {
  const { settings } = useSettings();
  const brand = settings.brandName || 'MasterShubhamVerma';
  return (
    <div className="grid min-h-screen bg-stone-100 lg:grid-cols-[1.05fr_1fr]">
      {/* brand panel: name, tagline and logo come from Site Settings in the admin */}
      <aside className="relative hidden overflow-hidden bg-charcoal text-white lg:block">
        <img src="/img/login.svg" alt="" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-charcoal via-charcoal/40 to-charcoal/10" />
        <div className="relative flex h-full flex-col justify-between p-12">
          <Link to="/" className="flex items-center gap-3">
            {settings.logo && <img src={settings.logo} alt="" className="h-9 w-auto" />}
            <span className="font-serif text-2xl">{brand}</span>
          </Link>
          <div>
            <p className="eyebrow mb-3">Website manager</p>
            <p className="max-w-sm font-serif text-3xl leading-snug">{settings.tagline || 'Art. Craft. Living.'}</p>
            <p className="mt-4 max-w-sm text-sm text-white/70">Add products, photos, services and homepage content. Changes appear on the website straight away.</p>
          </div>
        </div>
      </aside>

      <main className="flex min-h-screen flex-col">
        {/* compact brand header on phones and tablets */}
        <div className="relative h-36 overflow-hidden bg-charcoal sm:h-44 lg:hidden">
          <img src="/img/login.svg" alt="" className="absolute inset-0 h-full w-full object-cover" />
          <div className="absolute inset-0 bg-charcoal/55" />
          <Link to="/" className="relative flex h-full flex-col items-center justify-center px-4 text-center text-white">
            {settings.logo && <img src={settings.logo} alt="" className="mb-2 h-9 w-auto" />}
            <span className="font-serif text-2xl sm:text-3xl">{brand}</span>
            <span className="mt-1 text-xs tracking-[0.2em] text-gold">WEBSITE MANAGER</span>
          </Link>
        </div>
        <div className="grid flex-1 place-items-center px-4 py-8 sm:px-8">
          <div className="-mt-12 w-full max-w-md rounded-2xl border border-stone-200 bg-white p-6 shadow-xl shadow-charcoal/5 sm:p-8 lg:mt-0 lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none">
            <div className="mb-6 flex items-center gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-gold/15 text-gold"><ShieldCheck size={20} /></span>
              <div>
                <h1 className="font-serif text-2xl leading-tight">{title}</h1>
                {subtitle && <p className="text-sm text-stone-600">{subtitle}</p>}
              </div>
            </div>
            {children}
            <Link to="/" className="mt-8 block text-center text-sm text-stone-600 hover:text-gold">← Back to website</Link>
          </div>
        </div>
      </main>
    </div>
  );
}

export function Login() {
  const { login, admin, ready } = useAuth();
  const nav = useNavigate();
  const { state } = useLocation();
  const [f, setF] = useState({ email: '', password: '' });
  const [remember, setRemember] = useState(true);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { document.title = 'Admin login'; }, []);
  if (ready && admin) return <Navigate to="/admin/dashboard" replace />;
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setErr('');
    try { await login(f.email, f.password, remember); nav(state?.from?.startsWith('/admin') ? state.from : '/admin/dashboard', { replace: true }); } catch (er) { setErr(er.message); }
    setBusy(false);
  };
  return (
    <AuthFrame title="Welcome back" subtitle="Sign in to manage your website">
      <form onSubmit={submit} className="space-y-4">
        <FormRow label="Email"><input className="a-input" type="email" inputMode="email" autoComplete="username" required placeholder="you@example.com" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></FormRow>
        <FormRow label="Password"><PasswordInput required placeholder="Your password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></FormRow>
        <label className="flex min-h-[44px] cursor-pointer items-center gap-3 text-sm text-stone-600">
          <input type="checkbox" className="h-5 w-5 accent-[#8a6a3b]" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
          <span>Keep me signed in<span className="block text-xs text-stone-400">Stay signed in on this device. Untick on a shared computer.</span></span>
        </label>
        {err && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800" role="alert">{err}</p>}
        <button className="a-btn-primary w-full" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
        <Link to="/admin/forgot-password" className="block text-center text-sm text-stone-500 hover:text-gold">Forgot password?</Link>
      </form>
    </AuthFrame>
  );
}

export function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setErr('');
    try { await api.post('/admin/auth/forgot-password', { email }); setDone(true); } catch (er) { setErr(er.message); }
    setBusy(false);
  };
  return (
    <AuthFrame title="Reset password" subtitle="We will email you a secure link">
      {done ? <p className="text-sm text-stone-600">If that email belongs to an admin, a reset link is on its way. The link works for 30 minutes.</p> : (
        <form onSubmit={submit} className="space-y-4">
          <FormRow label="Admin email"><input className="a-input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></FormRow>
          {err && <p className="text-sm text-red-700" role="alert">{err}</p>}
          <button className="a-btn-primary w-full" disabled={busy}>{busy ? 'Sending…' : 'Send reset link'}</button>
        </form>
      )}
      <Link to="/admin/login" className="mt-5 block text-center text-sm text-stone-500 hover:text-gold">Back to sign in</Link>
    </AuthFrame>
  );
}

export function ResetPassword() {
  const [sp] = useSearchParams();
  const toast = useToast();
  const nav = useNavigate();
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const submit = async (e) => {
    e.preventDefault();
    if (pw.length < 8) return setErr('Password must be at least 8 characters');
    if (pw !== pw2) return setErr('Passwords do not match');
    setBusy(true); setErr('');
    try { await request('/admin/auth/reset-password', { method: 'POST', body: { token: sp.get('token') || '', newPassword: pw } }); toast('Password updated'); nav('/admin/login'); } catch (er) { setErr(er.message); }
    setBusy(false);
  };
  return (
    <AuthFrame title="New password" subtitle="Use at least 8 characters">
      <form onSubmit={submit} className="space-y-4">
        <FormRow label="New password"><PasswordInput autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} /></FormRow>
        <FormRow label="Confirm password"><PasswordInput autoComplete="new-password" value={pw2} onChange={(e) => setPw2(e.target.value)} /></FormRow>
        {err && <p className="text-sm text-red-700" role="alert">{err}</p>}
        <button className="a-btn-primary w-full" disabled={busy}>{busy ? 'Saving…' : 'Update password'}</button>
      </form>
    </AuthFrame>
  );
}
