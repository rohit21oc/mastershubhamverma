import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { personGraph } from './src/components/seoData.js';

// Google Search Console "HTML tag" verification must be present in the raw HTML (Google does not run JavaScript for it).
// Set VITE_GOOGLE_SITE_VERIFICATION on the website host to the content value Google gives you, then redeploy.
const googleVerification = (token) => ({
  name: 'google-site-verification',
  transformIndexHtml: (html) => (/^[\w-]{20,100}$/.test(token || '') ? html.replace('</head>', `    <meta name="google-site-verification" content="${token}" />\n  </head>`) : html),
});

// Search engines and link previews that do not run JavaScript read these from the raw HTML.
// Needs the public address (VITE_SITE_URL); without it only the address-free tags in index.html are used.
const staticSeo = (site) => ({
  name: 'static-seo',
  transformIndexHtml: (html) => {
    const base = /^https?:\/\/[^\s"<>]+$/.test(site || '') ? site.replace(/\/$/, '') : '';
    const ld = `<script type="application/ld+json" id="ld-person">${JSON.stringify(personGraph(base, { image: '/brand/portrait.webp' })).replace(/</g, '\\u003c')}</script>`;
    const tags = base
      ? `<link rel="canonical" href="${base}/" />\n    <meta property="og:url" content="${base}/" />\n    <meta property="og:image" content="${base}/brand/portrait.webp" />\n    ${ld}`
      : ld;
    return html.replace('<!--SITE_META-->', tags);
  },
});

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  return {
    plugins: [react(), googleVerification(env.VITE_GOOGLE_SITE_VERIFICATION), staticSeo(env.VITE_SITE_URL)],
    server: { port: 5173, proxy: { '/api': 'http://localhost:5000', '/uploads': 'http://localhost:5000' } },
  };
});
