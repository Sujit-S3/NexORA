import assert from 'node:assert/strict';
import { access, readFile } from 'node:fs/promises';
import { loadEnv } from 'vite';
import { DEFAULT_SITE_URL, PUBLIC_ROUTES, PROJECT_PROVENANCE, siteOrigin } from '../src/utils/seoMetadata.js';

const origin = siteOrigin(process.env.VITE_SITE_URL || loadEnv('production', process.cwd(), 'VITE_').VITE_SITE_URL);
const routes = JSON.parse(await readFile('vercel.json', 'utf8')).rewrites;
const sitemap = await readFile('dist/sitemap.xml', 'utf8');
const robots = await readFile('dist/robots.txt', 'utf8');
const expectedLocations = Object.keys(PUBLIC_ROUTES).map((path) => new URL(path, origin).href);
assert.deepEqual([...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]), expectedLocations);
assert(robots.includes(`Sitemap: ${origin}/sitemap.xml`));
assert(!robots.includes('staging.nexora.app'));

async function verifyShell(target, canonical, indexable) {
  const html = await readFile(`dist${target}`, 'utf8');
  assert.equal((html.match(/<title>/g) || []).length, 1, `${target}: title count`);
  assert.equal((html.match(/property="og:description"/g) || []).length, indexable ? 1 : 0, `${target}: Open Graph description count`);
  assert.equal((html.match(/name="description"/g) || []).length, indexable ? 1 : 0, `${target}: description count`);
  assert.equal((html.match(/rel="canonical"/g) || []).length, canonical ? 1 : 0, `${target}: canonical count`);
  if (canonical) assert(html.includes(`href="${canonical}"`));
  assert(html.includes(`content="${indexable ? 'index, follow' : 'noindex, nofollow'}"`));
  const verificationTags = [...html.matchAll(/<meta name="google-site-verification"[^>]*>/g)].map((match) => match[0]);
  if (target === '/index.html' && origin === DEFAULT_SITE_URL) {
    assert.deepEqual(verificationTags, ['<meta name="google-site-verification" content="f0gH3EdxER4HdYvo-iZnZ-ftDA34wgXZ9e3e6dsen4g" />']);
  } else {
    assert.deepEqual(verificationTags, [], `${target}: homepage-only Google verification tag`);
  }
  assert(html.includes('id="root"'));
  if (indexable) {
    assert(html.includes(PROJECT_PROVENANCE.label));
    assert(html.includes(`href="${PROJECT_PROVENANCE.portfolio}"`));
  } else {
    assert(!html.includes(PROJECT_PROVENANCE.portfolio));
  }
  assert(html.includes('type="module"'));
  for (const match of html.matchAll(/(?:src|href)="(\/assets\/[^" ]+)"/g)) await access(`dist${match[1]}`);
}

for (const path of Object.keys(PUBLIC_ROUTES)) {
  const expected = path === '/' ? '/index.html' : `/seo${path}.html`;
  assert.equal(routes.find((rule) => rule.source === path)?.destination, expected);
  await verifyShell(expected, new URL(path, origin).href, true);
}
assert.equal(routes.find((rule) => rule.source === '/product/:slug')?.destination, '/seo/product-entry.html');
assert.equal(routes.at(-1).destination, '/seo/private-entry.html');
await verifyShell('/seo/product-entry.html', null, true);
await verifyShell('/seo/private-entry.html', null, false);
console.log('Verified all public SEO route shells, canonical links, robots, sitemap and JS/CSS asset references.');
