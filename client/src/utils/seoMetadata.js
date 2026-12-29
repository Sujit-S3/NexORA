export const DEFAULT_SITE_URL = 'https://nex-ora-jade.vercel.app';
export const PROJECT_PROVENANCE = { creator: 'Sanapala Surya Sujit', label: 'Full-stack e-commerce portfolio project by Sanapala Surya Sujit.', portfolio: 'https://surya-sujit-portfolio.vercel.app/' };
const DEFAULT_IMAGE = '/logo-nexora.png';
export const PUBLIC_ROUTES = {
  '/': { title: 'NexORA | E-Commerce Project by Sanapala Surya Sujit', description: 'NexORA is Sanapala Surya Sujit’s full-stack e-commerce portfolio project featuring a luxury catalog, cart, checkout demo and AI shopping concierge.', heading: 'NexORA — full-stack luxury e-commerce project' },
  '/products': { title: 'Luxury Collections | NexORA', description: 'Explore premium fashion, watches, electronics, accessories, lifestyle products and gifts.', heading: 'Explore NexORA collections' },
  '/concierge': { title: 'AI Shopping Concierge | NexORA', description: 'Discover personalized product recommendations and gifting ideas with the NexORA shopping concierge.', heading: 'AI shopping concierge' },
  '/contact': { title: 'Contact | NexORA', description: 'Find contact and support information for NexORA.', heading: 'Contact NexORA' },
  '/privacy-policy': { title: 'Privacy Policy | NexORA', description: 'Read NexORA’s privacy policy.', heading: 'Privacy policy' },
  '/terms-of-service': { title: 'Terms of Service | NexORA', description: 'Read NexORA’s terms of service.', heading: 'Terms of service' },
};

export function siteOrigin(value) {
  if (!value) return DEFAULT_SITE_URL;
  const parsed = new URL(value);
  if (parsed.protocol !== 'https:' || parsed.username || parsed.password || parsed.pathname !== '/' || parsed.search || parsed.hash) {
    throw new Error('VITE_SITE_URL must be an HTTPS origin with no path, query, or fragment');
  }
  return parsed.origin;
}

export function routeMetadata(pathname) {
  const path = pathname.replace(/\/+$/, '') || '/';
  if (Object.hasOwn(PUBLIC_ROUTES, path)) {
    return { ...PUBLIC_ROUTES[path], path, noIndex: false };
  }
  if (/^\/product\/[^/]+$/.test(path)) {
    // Product details provide their canonical and product content after data
    // resolves. Do not send a misleading homepage canonical or early noindex.
    return { title: 'Product | NexORA', description: 'Explore a product from the NexORA collection.', heading: 'NexORA product', path: null, noIndex: false };
  }
  return { title: 'NexORA', description: '', heading: 'NexORA', path: null, noIndex: true };
}

export function absoluteMetadata(metadata, origin) {
  const path = metadata.path;
  // Only accept same-origin pathnames for canonical links. Query parameters
  // and fragments are intentionally omitted from route canonicals.
  let canonical = null;
  if (path && path.startsWith('/') && !path.startsWith('//')) {
    const candidate = new URL(path, origin);
    if (candidate.origin === origin) canonical = `${candidate.origin}${candidate.pathname}`;
  }
  let image = new URL(DEFAULT_IMAGE, origin).href;
  try {
    const candidate = new URL(metadata.image || DEFAULT_IMAGE, origin);
    if (['http:', 'https:'].includes(candidate.protocol)) image = candidate.href;
  } catch {
    // A malformed product image must not prevent valid page metadata.
  }
  return { ...metadata, canonical, image };
}
