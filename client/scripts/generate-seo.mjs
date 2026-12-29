import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { loadEnv } from 'vite';
import { absoluteMetadata, DEFAULT_SITE_URL, PUBLIC_ROUTES, PROJECT_PROVENANCE, routeMetadata, siteOrigin } from '../src/utils/seoMetadata.js';

// Use the same production-mode Vite environment as the browser bundle.
const origin = siteOrigin(process.env.VITE_SITE_URL || loadEnv('production', process.cwd(), 'VITE_').VITE_SITE_URL);
const template = await readFile('dist/index.html', 'utf8');
const marker = /<!-- SEO:START -->[\s\S]*?<!-- SEO:END -->/;
const root = /<div id="root"><\/div>/;
if (!marker.test(template) || !root.test(template)) throw new Error('Missing NexORA SEO template markers');

const escape = (value) => String(value).replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
const meta = (kind, name, content) => content ? `<meta ${kind}="${name}" content="${escape(content)}" />` : '';
const link = (canonical) => canonical ? `<link rel="canonical" href="${escape(canonical)}" />` : '';

function render(data) {
  const item = absoluteMetadata(data, origin);
  const tags = [
    `<title>${escape(item.title)}</title>`,
    meta('name', 'description', item.description),
    meta('name', 'robots', item.noIndex ? 'noindex, nofollow' : 'index, follow'),
    link(item.canonical),
    meta('property', 'og:type', 'website'),
    meta('property', 'og:url', item.canonical),
    meta('property', 'og:title', item.title),
    meta('property', 'og:description', item.description),
    meta('property', 'og:image', item.image),
    meta('name', 'twitter:card', 'summary_large_image'),
    meta('name', 'twitter:url', item.canonical),
    meta('name', 'twitter:title', item.title),
    meta('name', 'twitter:description', item.description),
    meta('name', 'twitter:image', item.image),
  ].filter(Boolean).join('\n    ');
  // A small, honest public route shell renders before the React app loads.
  // Never snapshot accounts, carts, private state, prices or product inventory.
  const body = item.noIndex ? '<div id="root"></div>' : `<div id="root"><main><h1>${escape(item.heading)}</h1><p>${escape(item.description)}</p><p>${escape(PROJECT_PROVENANCE.label)} <a href="${escape(PROJECT_PROVENANCE.portfolio)}">Sanapala Surya Sujit’s portfolio</a></p><nav aria-label="Public navigation"><a href="/">Home</a> · <a href="/products">Collections</a> · <a href="/concierge">Shopping concierge</a></nav></main></div>`;
  // This public ownership assertion belongs only to the verified URL-prefix homepage.
  const pageTemplate = item.path === '/' && origin === DEFAULT_SITE_URL
    ? template
    : template.replace(/^[ \t]*<meta name="google-site-verification"[^>]*>\r?\n?/gm, '');
  return pageTemplate.replace(marker, tags).replace(root, body);
}

await mkdir('dist/seo', { recursive: true });
for (const path of Object.keys(PUBLIC_ROUTES)) {
  const target = path === '/' ? 'dist/index.html' : `dist/seo${path}.html`;
  await writeFile(target, render(routeMetadata(path)));
}
await writeFile('dist/seo/product-entry.html', render(routeMetadata('/product/placeholder')));
await writeFile('dist/seo/private-entry.html', render(routeMetadata('/private')));
const locations = Object.keys(PUBLIC_ROUTES).map((path) => `  <url><loc>${escape(new URL(path, origin).href)}</loc></url>`).join('\n');
await writeFile('dist/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${locations}\n</urlset>\n`);
// Let crawlers see the noindex tags on private/non-public pages rather than
// blocking them from discovering the directive. The API is not a web page.
await writeFile('dist/robots.txt', `User-agent: *\nAllow: /\nDisallow: /api/\nSitemap: ${origin}/sitemap.xml\n`);
console.log(`Generated NexORA public SEO route shells, robots.txt and sitemap.xml for ${origin}`);
