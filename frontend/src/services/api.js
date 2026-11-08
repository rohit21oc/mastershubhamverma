const BASE = import.meta.env.VITE_API_URL || '';
let accessToken = null;
let refreshing = null;

export const setToken = (t) => { accessToken = t; };

async function raw(path, { method = 'GET', body, form, auth, signal } = {}) {
  const headers = {};
  if (!form && body) headers['Content-Type'] = 'application/json';
  if (auth && accessToken) headers.Authorization = `Bearer ${accessToken}`;
  let res;
  try {
    res = await fetch(`${BASE}/api${path}`, {
      method, headers, credentials: 'include', signal,
      body: form || (body ? JSON.stringify(body) : undefined),
    });
  } catch {
    const e = new Error(BASE || !import.meta.env.PROD
      ? 'Cannot reach the server. Check your internet, or try again in a minute (the server may be waking up).'
      : 'The website is not connected to its server (VITE_API_URL is missing).');
    e.status = 0;
    throw e;
  }
  return res;
}

async function tryRefresh() {
  if (!refreshing) {
    refreshing = raw('/admin/auth/refresh', { method: 'POST' })
      .then(async (r) => {
        if (!r.ok) return null;
        const d = await r.json();
        accessToken = d.accessToken;
        return d;
      })
      .finally(() => { refreshing = null; });
  }
  return refreshing;
}
export const restoreSession = tryRefresh;

export async function request(path, opts = {}) {
  let res = await raw(path, opts);
  if (res.status === 401 && opts.auth && !path.includes('/auth/')) {
    const ok = await tryRefresh();
    if (ok) res = await raw(path, opts);
    else window.dispatchEvent(new Event('msv:logout'));
  }
  // A 200 that is not JSON means the request hit the static site (HTML), i.e. VITE_API_URL is wrong or missing.
  if (res.ok && !(res.headers.get('content-type') || '').includes('json') && !path.includes('export.csv')) {
    const e = new Error('The website is not connected to its server (check VITE_API_URL and redeploy).');
    e.status = 0;
    throw e;
  }
  if (!res.ok) {
    let msg = 'Something went wrong';
    try { msg = (await res.json()).error || msg; } catch { /* non-json */ }
    const e = new Error(msg);
    e.status = res.status;
    throw e;
  }
  if ((res.headers.get('content-type') || '').includes('json')) return res.json();
  return res;
}

export const api = {
  get: (p, o) => request(p, o),
  post: (p, body, o) => request(p, { method: 'POST', body, ...o }),
};

export const admin = {
  get: (p) => request(`/admin${p}`, { auth: true }),
  post: (p, body) => request(`/admin${p}`, { method: 'POST', body, auth: true }),
  put: (p, body) => request(`/admin${p}`, { method: 'PUT', body, auth: true }),
  patch: (p, body) => request(`/admin${p}`, { method: 'PATCH', body, auth: true }),
  del: (p) => request(`/admin${p}`, { method: 'DELETE', auth: true }),
  upload: (files, folder) => {
    const form = new FormData();
    [...files].forEach((f) => form.append('files', f));
    form.append('folder', folder || 'gallery');
    return request('/admin/media/upload', { method: 'POST', form, auth: true });
  },
  async downloadCsv(query) {
    const res = await request(`/admin/enquiries/export.csv${query}`, { auth: true });
    const blob = await res.blob();
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'enquiries.csv';
    a.click();
    URL.revokeObjectURL(a.href);
  },
};

export const qs = (o) => {
  const p = new URLSearchParams();
  Object.entries(o).forEach(([k, v]) => v !== '' && v != null && p.set(k, v));
  const s = p.toString();
  return s ? `?${s}` : '';
};
