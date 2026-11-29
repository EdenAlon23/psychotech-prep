import { useEffect } from 'react';

const SITE = 'https://psychotech-prep.vercel.app';
const DEFAULT_IMAGE = `${SITE}/imagery/og-cover.jpg`;

interface Props {
  title: string;
  description: string;
  path?: string;
  image?: string;
  noIndex?: boolean;
}

/** Sets document title + Open Graph / Twitter tags per route. */
export default function PageMeta({
  title,
  description,
  path = '/',
  image = DEFAULT_IMAGE,
  noIndex = false,
}: Props) {
  useEffect(() => {
    const fullTitle = title.includes('PsychoTech') ? title : `${title} · PsychoTech Prep`;
    document.title = fullTitle;

    const upsert = (attr: 'name' | 'property', key: string, content: string) => {
      let el = document.head.querySelector(`meta[${attr}="${key}"]`) as HTMLMetaElement | null;
      if (!el) {
        el = document.createElement('meta');
        el.setAttribute(attr, key);
        document.head.appendChild(el);
      }
      el.content = content;
    };

    upsert('name', 'description', description);
    upsert('property', 'og:title', fullTitle);
    upsert('property', 'og:description', description);
    upsert('property', 'og:url', `${SITE}${path}`);
    upsert('property', 'og:image', image);
    upsert('name', 'twitter:title', fullTitle);
    upsert('name', 'twitter:description', description);
    upsert('name', 'twitter:image', image);
    upsert('name', 'robots', noIndex ? 'noindex,nofollow' : 'index,follow');

    let link = document.head.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (!link) {
      link = document.createElement('link');
      link.rel = 'canonical';
      document.head.appendChild(link);
    }
    link.href = `${SITE}${path}`;
  }, [title, description, path, image, noIndex]);

  return null;
}
