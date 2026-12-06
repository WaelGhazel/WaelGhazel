import { CONTENT, SITE, SITE_URL, localPath, otherLangPath, langFromPath, type Lang } from './content';

export type PageMeta = {
  title: string;
  description: string;
  lang: Lang;
  path: string;
  noindex: boolean;
  ogType: 'profile' | 'website' | 'article';
  jsonLd: object[];
};

const PAPER_DOI = '10.1007/978-3-032-37966-5_8';

/** Every public route, in both languages (router paths, without the base path). */
export function allRoutes(): string[] {
  const pages = ['/', '/research/', '/vault/', ...CONTENT.en.projects.items.map(p => `/projects/${p.slug}/`)];
  return [...pages, ...pages.map(p => localPath('fr', p))];
}

/** Absolute URL for a router path. */
export const absoluteUrl = (path: string) => `${SITE_URL}${path}`;

export function alternatePaths(path: string) {
  const en = langFromPath(path) === 'en' ? path : otherLangPath(path);
  return { en, fr: otherLangPath(en) };
}

function personLd(lang: Lang) {
  const c = CONTENT[lang];
  return {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: SITE.fullName,
    alternateName: SITE.name,
    url: `${SITE_URL}/`,
    image: `${SITE_URL}/profile.jpg`,
    jobTitle: c.hero.title,
    worksFor: { '@type': 'Organization', name: 'NeoLedge' },
    alumniOf: [
      { '@type': 'CollegeOrUniversity', name: 'ENSI, University of Manouba' },
      { '@type': 'CollegeOrUniversity', name: 'ESEN, University of Manouba' },
    ],
    knowsLanguage: ['fr', 'en', 'ar'],
    sameAs: [SITE.linkedin, SITE.github],
  };
}

function paperLd() {
  const p = CONTENT.en.research.publication;
  return {
    '@context': 'https://schema.org',
    '@type': 'ScholarlyArticle',
    headline: p.title,
    name: p.title,
    author: p.authors.map(name => ({ '@type': 'Person', name })),
    datePublished: '2026-09-29',
    publisher: { '@type': 'Organization', name: 'Springer, Cham' },
    isPartOf: {
      '@type': 'PublicationVolume',
      volumeNumber: '16928',
      isPartOf: { '@type': 'Periodical', name: 'Lecture Notes in Computer Science' },
    },
    pagination: '79-93',
    identifier: { '@type': 'PropertyValue', propertyID: 'DOI', value: PAPER_DOI },
    sameAs: `https://doi.org/${PAPER_DOI}`,
  };
}

/** Title, description and structured data for a router path. */
export function getMeta(path: string): PageMeta {
  const lang = langFromPath(path);
  const c = CONTENT[lang];
  const enPath = lang === 'en' ? path : otherLangPath(path);
  const base = { lang, path, noindex: false, ogType: 'website' as const, jsonLd: [] as object[] };
  const name = SITE.name;

  if (enPath === '/') {
    return {
      ...base,
      title: lang === 'en' ? `${name} | Applied AI & Data Engineer` : `${name} | Ingénieur IA & Data`,
      description:
        lang === 'en'
          ? `${name}, Applied AI & Data Engineer: OCR + LLM document automation and published AI security research (Springer LNCS).`
          : `${name}, ingénieur IA & Data : automatisation documentaire OCR + LLM et recherche publiée sur la sécurité par l’IA (Springer LNCS).`,
      ogType: 'profile',
      jsonLd: [personLd(lang)],
    };
  }
  if (enPath === '/research/') {
    return {
      ...base,
      title: lang === 'en' ? `Research & Publications | ${name}` : `Recherche & publications | ${name}`,
      description: `${c.research.phd.topic} ${c.research.publication.title} (CDVE 2026, Springer LNCS).`,
      ogType: 'article',
      jsonLd: [paperLd()],
    };
  }
  if (enPath === '/vault/') {
    return { ...base, title: `${c.ui.vault.title} | ${name}`, description: c.ui.vault.intro, noindex: true };
  }
  const slug = enPath.match(/^\/projects\/([^/]+)\/$/)?.[1];
  const project = c.projects.items.find(p => p.slug === slug);
  if (project) {
    return {
      ...base,
      title: `${project.title} | ${name}`,
      description: project.context.split('. ')[0].replace(/\.?$/, '.'),
      ogType: 'article',
    };
  }
  return { ...base, title: `${c.ui.notFoundTitle} | ${name}`, description: c.ui.notFoundText, noindex: true };
}
