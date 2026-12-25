import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Link, MemoryRouter } from 'react-router-dom';
import RouteSEO from './RouteSEO';
import { DEFAULT_SITE_URL } from '../../utils/seoMetadata';

afterEach(() => {
  cleanup();
  document.head.querySelectorAll('title, meta[name="description"], meta[name="robots"], link[rel="canonical"], meta[property^="og:"], meta[name^="twitter:"]').forEach((node) => node.remove());
});

describe('NexORA route SEO navigation', () => {
  it('preserves public route navigation and clears public metadata on private paths', () => {
    render(<MemoryRouter initialEntries={['/']}>
      <RouteSEO />
      <Link to="/products?category=watches">Collections</Link>
      <Link to="/concierge">Concierge</Link>
      <Link to="/cart">Cart</Link>
    </MemoryRouter>);
    const canonical = () => document.head.querySelector('link[rel="canonical"]')?.href;
    expect(canonical()).toBe(`${DEFAULT_SITE_URL}/`);
    fireEvent.click(screen.getByText('Collections'));
    expect(canonical()).toBe(`${DEFAULT_SITE_URL}/products`);
    fireEvent.click(screen.getByText('Concierge'));
    expect(canonical()).toBe(`${DEFAULT_SITE_URL}/concierge`);
    fireEvent.click(screen.getByText('Cart'));
    expect(canonical()).toBeUndefined();
    expect(document.head.querySelector('meta[name="robots"]').content).toBe('noindex, nofollow');
  });
});
