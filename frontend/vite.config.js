import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

// Google Search Console "HTML tag" verification must be present in the raw HTML (Google does not run JavaScript for it).
// Set VITE_GOOGLE_SITE_VERIFICATION on the website host to the content value Google gives you, then redeploy.
const googleVerification = (token) => ({
  name: 'google-site-verification',
  transformIndexHtml: (html) => (/^[\w-]{20,100}$/.test(token || '') ? html.replace('</head>', `    <meta name="google-site-verification" content="${token}" />\n  </head>`) : html),
});

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  return {
    plugins: [react(), googleVerification(env.VITE_GOOGLE_SITE_VERIFICATION)],
    server: { port: 5173, proxy: { '/api': 'http://localhost:5000', '/uploads': 'http://localhost:5000' } },
  };
});
