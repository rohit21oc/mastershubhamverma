import { esc } from './emailTemplates.js';

export const STATIC_PATHS = ['/', '/our-services', '/about', '/blog', '/shattered-glass-art', '/interiors-decor', '/handlooms-handicrafts', '/our-story', '/projects', '/gallery', '/contact', '/faq', '/privacy-policy', '/cookie-policy'];

/** entries: [{ path, lastmod? }] -> sitemap XML. Paths are escaped. */
export function buildSitemap(base, entries) {
  const seen = new Set();
  const rows = entries
    .filter((e) => e.path && !seen.has(e.path) && seen.add(e.path))
    .map((e) => `<url><loc>${esc(base + (e.path === '/' ? '' : e.path))}</loc>${e.lastmod ? `<lastmod>${new Date(e.lastmod).toISOString().slice(0, 10)}</lastmod>` : ''}</url>`);
  return `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${rows.join('')}</urlset>`;
}

export function buildRobots(base) {
  return ['User-agent: *', 'Allow: /', 'Disallow: /admin', base ? `\nSitemap: ${base}/sitemap.xml` : ''].join('\n').trim() + '\n';
}
