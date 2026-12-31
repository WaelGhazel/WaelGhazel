// Pre-renders every public page to static HTML after `vite build`, so crawlers and link
// previews see real content. Also writes 404.html, sitemap.xml and robots.txt, and fails the
// build when a French text is missing or when private Vault text leaks into the output.
import { readFile, writeFile, mkdir, rm, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');
const ssrDir = join(root, 'dist-ssr');

const esc = s => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Every key and non-empty text in English must exist in French with the same shape. */
function checkFrench(en, fr, path = '') {
  const errors = [];
  if (Array.isArray(en)) {
    if (!Array.isArray(fr)) return [`${path}: missing in French`];
    // A list of sentences may be split differently in French; it only must not be empty.
    if (en.every(v => typeof v === 'string')) return en.length && !fr.length ? [`${path}: empty in French`] : [];
    if (fr.length !== en.length) return [`${path}: list length differs`];
    en.forEach((v, i) => errors.push(...checkFrench(v, fr[i], `${path}[${i}]`)));
  } else if (en && typeof en === 'object') {
    if (!fr || typeof fr !== 'object') return [`${path}: missing in French`];
    for (const k of Object.keys(en)) errors.push(...checkFrench(en[k], fr[k], `${path}.${k}`));
  } else if (typeof en === 'string' && en !== '' && (typeof fr !== 'string' || fr === '')) {
    errors.push(`${path}: missing in French`);
  }
  return errors;
}

/** Collect sentences from the private Vault content and make sure none appears in the build. */
async function checkNoPrivateLeak() {
  const privateDir = join(root, 'private');
  if (!existsSync(privateDir)) return;
  const phrases = new Set();
  const walk = async dir => {
    for (const entry of await readdir(dir, { withFileTypes: true })) {
      const p = join(dir, entry.name);
      if (entry.isDirectory()) await walk(p);
      else if (entry.name === 'vault.json') {
        // Section names are public (they match the access groups); item titles are not.
        for (const s of JSON.parse(await readFile(p, 'utf8')).sections)
          for (const i of s.items)
            for (const t of typeof i.title === 'string' ? [i.title] : Object.values(i.title)) if (t.length >= 24) phrases.add(t);
      } else if (entry.name.endsWith('.json') && entry.name !== 'passcodes.json') {
        const text = await readFile(p, 'utf8');
        for (const m of text.matchAll(/"([^"\\]{24,})"/g)) phrases.add(m[1]);
      } else if (entry.name === 'passcodes.json') {
        for (const e of JSON.parse(await readFile(p, 'utf8'))) phrases.add(e.passcode);
      }
    }
  };
  await walk(privateDir);
  const files = [];
  const collect = async dir => {
    for (const entry of await readdir(dir, { withFileTypes: true })) {
      const p = join(dir, entry.name);
      if (entry.isDirectory()) await collect(p);
      else if (/\.(html|js|css|json|txt|xml)$/.test(entry.name)) files.push(p);
    }
  };
  await collect(dist);
  for (const f of files) {
    const text = await readFile(f, 'utf8');
    for (const phrase of phrases) {
      if (text.includes(phrase)) throw new Error(`Private text found in ${f}: "${phrase.slice(0, 40)}…"`);
    }
  }
}

const ssr = await import(pathToFileURL(join(ssrDir, 'entry-server.js')).href);
const { render, allRoutes, getMeta, alternatePaths, absoluteUrl, PORTRAIT_URL, CONTENT, SITE } = ssr;

const missing = checkFrench(CONTENT.en, CONTENT.fr);
if (missing.length) {
  console.error('French content is incomplete:\n  ' + missing.join('\n  '));
  process.exit(1);
}

const template = await readFile(join(dist, 'index.html'), 'utf8');

function headFor(path) {
  const m = getMeta(path);
  const alt = alternatePaths(path);
  const url = absoluteUrl(path);
  const image = `${absoluteUrl('/')}${m.lang === 'fr' ? 'og-image-fr.png' : 'og-image.png'}`;
  const tags = [
    `<meta name="description" content="${esc(m.description)}">`,
    `<link rel="canonical" href="${url}">`,
    m.noindex ? `<meta name="robots" content="noindex, nofollow">` : '',
    `<link rel="alternate" hreflang="en" href="${absoluteUrl(alt.en)}">`,
    `<link rel="alternate" hreflang="fr" href="${absoluteUrl(alt.fr)}">`,
    `<link rel="alternate" hreflang="x-default" href="${absoluteUrl(alt.en)}">`,
    `<meta property="og:type" content="${m.ogType}">`,
    `<meta property="og:title" content="${esc(m.title)}">`,
    `<meta property="og:description" content="${esc(m.description)}">`,
    `<meta property="og:url" content="${url}">`,
    `<meta property="og:site_name" content="${esc(SITE.name)}">`,
    `<meta property="og:image" content="${image}">`,
    `<meta property="og:image:width" content="1200">`,
    `<meta property="og:image:height" content="630">`,
    `<meta property="og:image:alt" content="${esc(m.title)}">`,
    `<meta property="og:locale" content="${m.lang === 'fr' ? 'fr_FR' : 'en_US'}">`,
    `<meta property="og:locale:alternate" content="${m.lang === 'fr' ? 'en_US' : 'fr_FR'}">`,
    m.ogType === 'profile' ? `<meta property="profile:first_name" content="Wael"><meta property="profile:last_name" content="Ghazel">` : '',
    `<meta name="publish_date" property="og:publish_date" content="2026-12-06T00:00:00+01:00">`,
    `<meta name="twitter:card" content="summary_large_image">`,
    `<meta name="twitter:title" content="${esc(m.title)}">`,
    `<meta name="twitter:description" content="${esc(m.description)}">`,
    `<meta name="twitter:image" content="${image}">`,
    SITE.googleSiteVerification ? `<meta name="google-site-verification" content="${esc(SITE.googleSiteVerification)}">` : '',
    ...m.jsonLd.map(o => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`),
  ];
  return { meta: m, head: tags.filter(Boolean).join('\n  ') };
}

function page(path) {
  const { meta, head } = headFor(path);
  return template
    .replace('<html lang="en">', `<html lang="${meta.lang}">`)
    .replace(/<title>.*?<\/title>/, `<title>${esc(meta.title)}</title>`)
    .replace('<!--app-head-->', head)
    .replace('<!--app-html-->', render(path));
}

const routes = allRoutes();
for (const path of routes) {
  const dir = join(dist, path);
  await mkdir(dir, { recursive: true });
  await writeFile(join(dir, 'index.html'), page(path));
}
await writeFile(join(dist, '404.html'), page('/404/'));

// sitemap.xml: public pages in both languages, with their alternates (the Vault is left out)
const today = new Date().toISOString().slice(0, 10);
const urls = routes
  .filter(p => !p.includes('/vault/'))
  .map(p => {
    const alt = alternatePaths(p);
    // The portrait is on the home page only.
    const image = alt.en !== '/' ? '' : `
    <image:image>
      <image:loc>${PORTRAIT_URL}</image:loc>
    </image:image>`;
    return `  <url>
    <loc>${absoluteUrl(p)}</loc>
    <lastmod>${today}</lastmod>
    <xhtml:link rel="alternate" hreflang="en" href="${absoluteUrl(alt.en)}"/>
    <xhtml:link rel="alternate" hreflang="fr" href="${absoluteUrl(alt.fr)}"/>${image}
  </url>`;
  })
  .join('\n');
await writeFile(
  join(dist, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${urls}
</urlset>
`,
);

// robots.txt only takes effect at the domain root. The vault is not listed on purpose: its
// pages carry noindex, and naming the URL here would advertise it.
await writeFile(
  join(dist, 'robots.txt'),
  `User-agent: *
Allow: /

Sitemap: ${absoluteUrl('/sitemap.xml')}
`,
);

await rm(ssrDir, { recursive: true, force: true });
await checkNoPrivateLeak();
console.log(`Pre-rendered ${routes.length} pages, 404.html, sitemap.xml and robots.txt.`);
