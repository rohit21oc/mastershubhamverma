import { useEffect, useState } from 'react';
import { Link, NavLink, Navigate, Outlet, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  LayoutDashboard, Home, Info, Package, Tags, Layers, FolderKanban, Images, FolderOpen, Inbox, Mail, HelpCircle, Phone, PanelTop, Search, UserCog, Menu, X, LogOut, ExternalLink,
} from 'lucide-react';
import { useAuth, useToast } from '../../context';
import { api, request } from '../../services/api';
import { Spinner } from '../../components/ui';
import { FormRow } from './kit';

const NAV = [
  ['/admin/dashboard', 'Dashboard', LayoutDashboard], ['/admin/homepage', 'Homepage', Home], ['/admin/about', 'About Us', Info],
  ['/admin/products', 'Products', Package], ['/admin/categories', 'Categories', Tags], ['/admin/services', 'Services', Layers],
  ['/admin/projects', 'Projects', FolderKanban], ['/admin/gallery', 'Gallery', Images], ['/admin/media', 'Media Library', FolderOpen],
  ['/admin/enquiries', 'Enquiries', Inbox], ['/admin/messages', 'Contact Messages', Mail], ['/admin/faq', 'FAQ', HelpCircle],
  ['/admin/contact-info', 'Contact Information', Phone], ['/admin/header-footer', 'Header & Footer', PanelTop], ['/admin/seo', 'SEO Settings', Search],
  ['/admin/account', 'Account Settings', UserCog],
];

export function AdminLayout() {
  const { admin, ready, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const loc = useLocation();
  useEffect(() => { setOpen(false); document.title = 'Admin | MasterShubhamVerma'; }, [loc.pathname]);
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
        <main className="mx-auto max-w-6xl p-4 md:p-8"><Outlet /></main>
      </div>
    </div>
  );
}

function AuthFrame({ title, children }) {
  return (
    <div className="grid min-h-screen place-items-center bg-stone-100 p-4">
      <div className="w-full max-w-sm rounded-xl border border-stone-200 bg-white p-7 shadow-sm">
        <p className="eyebrow">Admin</p>
        <h1 className="mb-6 mt-1 font-serif text-2xl">{title}</h1>
        {children}
      </div>
    </div>
  );
}

export function Login() {
  const { login, admin, ready } = useAuth();
  const nav = useNavigate();
  const { state } = useLocation();
  const [f, setF] = useState({ email: '', password: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { document.title = 'Admin login'; }, []);
  if (ready && admin) return <Navigate to="/admin/dashboard" replace />;
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setErr('');
    try { await login(f.email, f.password); nav(state?.from?.startsWith('/admin') ? state.from : '/admin/dashboard', { replace: true }); } catch (er) { setErr(er.message); }
    setBusy(false);
  };
  return (
    <AuthFrame title="Sign in">
      <form onSubmit={submit} className="space-y-4">
        <FormRow label="Email"><input className="a-input" type="email" autoComplete="username" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></FormRow>
        <FormRow label="Password"><input className="a-input" type="password" autoComplete="current-password" required value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></FormRow>
        {err && <p className="text-sm text-red-700" role="alert">{err}</p>}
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
    <AuthFrame title="Reset password">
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
    <AuthFrame title="Choose a new password">
      <form onSubmit={submit} className="space-y-4">
        <FormRow label="New password"><input className="a-input" type="password" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} /></FormRow>
        <FormRow label="Confirm password"><input className="a-input" type="password" autoComplete="new-password" value={pw2} onChange={(e) => setPw2(e.target.value)} /></FormRow>
        {err && <p className="text-sm text-red-700" role="alert">{err}</p>}
        <button className="a-btn-primary w-full" disabled={busy}>{busy ? 'Saving…' : 'Update password'}</button>
      </form>
    </AuthFrame>
  );
}
