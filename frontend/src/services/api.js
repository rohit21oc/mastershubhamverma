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

// Only a real 401/403 means "not signed in". A sleeping Render API answers 502/503 or times out for up to a minute:
// retry a few times instead of throwing a signed-in admin back to the login page.
async function refreshOnce() {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    try {
      const r = await raw('/admin/auth/refresh', { method: 'POST' });
      if (r.ok) {
        const d = await r.json().catch(() => null); // HTML here = wrong VITE_API_URL, do not keep retrying
        if (!d) return null;
        accessToken = d.accessToken;
        return d;
      }
      if (r.status === 401 || r.status === 403 || r.status === 429) return null;
    } catch { /* network error: retry */ }
    await new Promise((res) => setTimeout(res, 2500 * (attempt + 1)));
  }
  return null;
}

async function tryRefresh() {
  if (!refreshing) refreshing = refreshOnce().finally(() => { refreshing = null; });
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

/* Phone/HD photos are often 5-15 MB. Resize to max 2000px and re-encode as WebP in the browser
   so the upload is ~10x smaller. Falls back to the original file if anything fails. */
async function shrinkImage(file, max = 2000) {
  try {
    if (!/^image\/(jpeg|png|webp)$/.test(file.type) || file.size < 400 * 1024) return file;
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas');
    c.width = Math.round(bmp.width * scale);
    c.height = Math.round(bmp.height * scale);
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    bmp.close?.();
    const blob = await new Promise((r) => c.toBlob(r, 'image/webp', 0.86));
    if (!blob || blob.size >= file.size) return file;
    return new File([blob], file.name.replace(/\.[^.]+$/, '') + '.webp', { type: 'image/webp' });
  } catch { return file; }
}

export const admin = {
  get: (p) => request(`/admin${p}`, { auth: true }),
  post: (p, body) => request(`/admin${p}`, { method: 'POST', body, auth: true }),
  put: (p, body) => request(`/admin${p}`, { method: 'PUT', body, auth: true }),
  patch: (p, body) => request(`/admin${p}`, { method: 'PATCH', body, auth: true }),
  del: (p) => request(`/admin${p}`, { method: 'DELETE', auth: true }),
  upload: async (files, folder) => {
    const form = new FormData();
    const small = await Promise.all([...files].map(shrinkImage));
    small.forEach((f) => form.append('files', f));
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
