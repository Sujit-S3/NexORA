import { useEffect } from 'react';
import { absoluteMetadata, siteOrigin } from '../../utils/seoMetadata';

const origin = siteOrigin(import.meta.env.VITE_SITE_URL);

function setHeadTag(tag, selector, attrs, value) {
  const nodes = [...document.head.querySelectorAll(selector)];
  if (!value) {
    nodes.forEach((node) => node.remove());
    return;
  }
  const node = nodes.shift() || document.createElement(tag);
  nodes.forEach((duplicate) => duplicate.remove());
  Object.entries(attrs).forEach(([name, content]) => node.setAttribute(name, content));
  if (!node.isConnected) document.head.appendChild(node);
}

function setMeta(attribute, name, value) {
  setHeadTag('meta', `meta[${attribute}="${name}"]`, { [attribute]: name, content: value }, value);
}

// Update the existing static head rather than appending a second set of SEO
// tags when React renders. The initial HTML and client route metadata agree.
export default function SEO({ title, description, image, path, noIndex = false }) {
  useEffect(() => {
    const data = absoluteMetadata({ title, description, image, path, noIndex }, origin);
    const titles = [...document.head.querySelectorAll('title')];
    titles.slice(1).forEach((node) => node.remove());
    document.title = data.title;
    setMeta('name', 'description', data.description);
    setMeta('name', 'robots', data.noIndex ? 'noindex, nofollow' : 'index, follow');
    setHeadTag('link', 'link[rel="canonical"]', { rel: 'canonical', href: data.canonical }, data.canonical);
    setMeta('property', 'og:type', 'website');
    setMeta('property', 'og:url', data.canonical);
    setMeta('property', 'og:title', data.title);
    setMeta('property', 'og:description', data.description);
    setMeta('property', 'og:image', data.image);
    setMeta('name', 'twitter:card', 'summary_large_image');
    setMeta('name', 'twitter:url', data.canonical);
    setMeta('name', 'twitter:title', data.title);
    setMeta('name', 'twitter:description', data.description);
    setMeta('name', 'twitter:image', data.image);
  }, [title, description, image, path, noIndex]);
  return null;
}
