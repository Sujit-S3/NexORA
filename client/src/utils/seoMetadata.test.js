import { describe, expect, it } from 'vitest';
import { absoluteMetadata, DEFAULT_SITE_URL, PUBLIC_ROUTES, PROJECT_PROVENANCE, routeMetadata, siteOrigin } from './seoMetadata';

describe('search indexing metadata', () => {
  it('uses the verified public host and permits a future HTTPS origin', () => {
    expect(siteOrigin()).toBe('https://nex-ora-jade.vercel.app');
    expect(siteOrigin('https://shop.example.org/')).toBe('https://shop.example.org');
    expect(() => siteOrigin('https://shop.example.org/staging')).toThrow();
  });
  it('gives every public route its own canonical and unique title', () => {
    const pages = Object.keys(PUBLIC_ROUTES).map((path) => absoluteMetadata(routeMetadata(path), DEFAULT_SITE_URL));
    expect(new Set(pages.map((item) => item.title)).size).toBe(pages.length);
    expect(new Set(pages.map((item) => item.canonical)).size).toBe(pages.length);
    expect(pages.every((item) => !item.noIndex && item.canonical.startsWith(DEFAULT_SITE_URL))).toBe(true);
    expect(absoluteMetadata(routeMetadata('/products/'), DEFAULT_SITE_URL).canonical).toBe(`${DEFAULT_SITE_URL}/products`);
  });
  it('distinguishes the portfolio project with the public creator identity', () => {
    const home = routeMetadata('/');
    expect(home.title).toContain(PROJECT_PROVENANCE.creator);
    expect(home.description).toContain(PROJECT_PROVENANCE.creator);
    expect(home.description).toContain('portfolio project');
    expect(PROJECT_PROVENANCE.portfolio).toBe('https://surya-sujit-portfolio.vercel.app/');
  });
  it('does not index private or invalid routes', () => {
    for (const path of ['/admin', '/admin/orders', '/cart', '/checkout', '/wishlist', '/profile', '/orders/123', '/guest-receipt', '/payment-success', '/account-settings', '/login', '/forgot-password', '/unknown']) {
      const result = absoluteMetadata(routeMetadata(path), DEFAULT_SITE_URL);
      expect(result.noIndex, path).toBe(true);
      expect(result.canonical, path).toBeNull();
    }
  });
  it('does not give dynamic product shells a wrong homepage canonical', () => {
    const shell = absoluteMetadata(routeMetadata('/product/example'), DEFAULT_SITE_URL);
    expect(shell.noIndex).toBe(false);
    expect(shell.canonical).toBeNull();
    const item = absoluteMetadata({ title: 'Example', path: '/product/example?tracking=x#more' }, DEFAULT_SITE_URL);
    expect(item.canonical).toBe(`${DEFAULT_SITE_URL}/product/example`);
    expect(absoluteMetadata({ path: '//outside.example' }, DEFAULT_SITE_URL).canonical).toBeNull();
  });
});
