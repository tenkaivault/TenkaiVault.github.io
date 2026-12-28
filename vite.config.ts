import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(({ command, mode }) => {
  const isProdBuild = command === 'build' && mode === 'production';
  return {
    base: '/',
    define: isProdBuild
      ? { 'process.env.NODE_ENV': JSON.stringify('production') }
      : undefined,
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(import.meta.dirname, 'dist');
          const srcAssets = path.resolve(import.meta.dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
          const builtIndex = path.resolve(distDir, 'index.html');
          if (fs.existsSync(builtIndex)) {
            fs.copyFileSync(builtIndex, path.resolve(distDir, '404.html'));
            const nojekyll = path.resolve(distDir, '.nojekyll');
            if (!fs.existsSync(nojekyll)) {
              fs.writeFileSync(nojekyll, '');
            }
          }
          const rawSiteUrl = (process.env.SITE_URL || process.env.APP_URL || '').trim().replace(/\/+$/, '');
          if (rawSiteUrl && /^https?:\/\//i.test(rawSiteUrl) && !rawSiteUrl.includes('MY_APP_URL')) {
            const safeLoc = rawSiteUrl
              .replace(/&/g, '&amp;')
              .replace(/</g, '&lt;')
              .replace(/>/g, '&gt;')
              .replace(/"/g, '&quot;')
              .replace(/'/g, '&apos;');
            const today = new Date().toISOString().slice(0, 10);
            const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url>\n    <loc>${safeLoc}/</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>daily</changefreq>\n    <priority>1.0</priority>\n  </url>\n</urlset>\n`;
            fs.writeFileSync(path.resolve(distDir, 'sitemap.xml'), sitemap, 'utf8');
            fs.writeFileSync(
              path.resolve(distDir, 'robots.txt'),
              `User-agent: *\nAllow: /\nDisallow: /api/\nSitemap: ${rawSiteUrl}/sitemap.xml\n`,
              'utf8'
            );
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('node_modules')) {
              if (
                id.includes('/node_modules/react/') ||
                id.includes('/node_modules/react-dom/') ||
                id.includes('/node_modules/scheduler/')
              ) {
                return 'vendor-react';
              }
              if (id.includes('/node_modules/@supabase/')) {
                return 'vendor-supabase';
              }
            }
            return undefined;
          },
        },
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
