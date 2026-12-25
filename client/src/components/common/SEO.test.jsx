import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render } from '@testing-library/react';
import SEO from './SEO';
import { DEFAULT_SITE_URL, routeMetadata } from '../../utils/seoMetadata';

const selector = 'title, meta[name="description"], meta[name="robots"], link[rel="canonical"], meta[property^="og:"], meta[name^="twitter:"]';
afterEach(() => {
  cleanup();
  document.head.querySelectorAll(selector).forEach((node) => node.remove());
});

describe('SEO DOM updates', () => {
  it('reuses initial static tags and updates canonical on public/private navigation', () => {
    document.head.innerHTML = '<title>Old</title><title>Duplicate</title><meta name="description" content="Old"><meta property="og:description" content="Old"><meta property="og:description" content="Duplicate"><link rel="canonical" href="https://wrong.example/">';
    const { rerender } = render(<SEO {...routeMetadata('/products')} />);
    expect(document.head.querySelectorAll('title')).toHaveLength(1);
    expect(document.head.querySelectorAll('meta[property="og:description"]')).toHaveLength(1);
    expect(document.head.querySelector('link[rel="canonical"]').href).toBe(`${DEFAULT_SITE_URL}/products`);
    expect(document.title).toBe('Luxury Collections | NexORA');
    rerender(<SEO {...routeMetadata('/checkout')} />);
    expect(document.head.querySelector('link[rel="canonical"]')).toBeNull();
    expect(document.head.querySelector('meta[name="robots"]').content).toBe('noindex, nofollow');
    rerender(<SEO title="Sample product | NexORA" description="Sample" path="/product/sample" />);
    expect(document.head.querySelector('link[rel="canonical"]').href).toBe(`${DEFAULT_SITE_URL}/product/sample`);
    expect(document.head.querySelector('meta[name="robots"]').content).toBe('index, follow');
    expect(document.head.querySelectorAll('meta[name="description"]')).toHaveLength(1);
  });
});
