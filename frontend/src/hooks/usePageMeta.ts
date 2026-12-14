import { useEffect } from 'react';

export interface PageMeta {
  title: string;
  description: string;
  robots: string;
  jsonLd?: unknown;
}

const JSON_LD_ID = 'page-jsonld';

function upsertMeta(
  key: string,
  content: string,
  attribute: 'name' | 'property' = 'name',
): void {
  let element = document.head.querySelector<HTMLMetaElement>(
    `meta[${attribute}="${key}"]`,
  );
  if (!element) {
    element = document.createElement('meta');
    element.setAttribute(attribute, key);
    document.head.appendChild(element);
  }
  element.setAttribute('content', content);
}

export function usePageMeta({
  title,
  description,
  robots,
  jsonLd,
}: PageMeta): void {
  useEffect(() => {
    document.title = title;
    upsertMeta('description', description);
    upsertMeta('robots', robots);
    upsertMeta('og:title', title, 'property');
    upsertMeta('og:description', description, 'property');
    upsertMeta('twitter:title', title);
    upsertMeta('twitter:description', description);

    document.getElementById(JSON_LD_ID)?.remove();
    let script: HTMLScriptElement | null = null;
    if (jsonLd) {
      script = document.createElement('script');
      script.type = 'application/ld+json';
      script.id = JSON_LD_ID;
      script.textContent = JSON.stringify(jsonLd);
      document.head.appendChild(script);
    }

    return () => {
      script?.remove();
    };
  }, [title, description, robots, jsonLd]);
}
