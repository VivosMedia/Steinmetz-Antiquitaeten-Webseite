// Läuft vor jedem "next build" (siehe package.json) und hält alles Suchmaschinen-Relevante
// synchron mit public/products.json: Produktkarten, strukturierte Daten, Produktseiten, Sitemap.
// Das Admin-Panel ändert nur products.json und Fotos; ohne diesen Schritt veralten die Seiten.
import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  BASE, LABELS, esc, gridHtml, countText, sortItems, productMeta, productHtml,
} from '../public/katalog.mjs';

const PUBLIC = join(dirname(fileURLToPath(import.meta.url)), '..', 'public');
const read = (f) => readFileSync(join(PUBLIC, f), 'utf8');
const write = (f, s) => writeFileSync(join(PUBLIC, f), s);

// Bricht den Build ab, wenn eine Stelle fehlt. Dann bleibt die bisherige Website online.
function replaceOnce(html, pattern, value, what) {
  const hits = html.match(new RegExp(pattern.source, pattern.flags.replace('g', '') + 'g')) || [];
  if (hits.length !== 1) throw new Error(`${what}: Stelle ${hits.length}x gefunden, erwartet 1x`);
  return html.replace(pattern, () => value);
}

const jsonLd = (data) => `<script type="application/ld+json" id="seo-jsonld">\n${
  JSON.stringify(data, null, 2).replace(/</g, '\\u003c')}\n  </script>`;
const JSONLD = /<script type="application\/ld\+json" id="seo-jsonld">[\s\S]*?<\/script>/;

const breadcrumb = (...items) => ({
  '@type': 'BreadcrumbList',
  itemListElement: items.map(([name, url], i) => ({ '@type': 'ListItem', position: i + 1, name, item: url })),
});

const products = JSON.parse(read('products.json'));
const urls = [];
const addUrl = (loc, images = []) => urls.push({ loc, images });

addUrl(`${BASE}/`);

for (const [cat, label] of Object.entries(LABELS)) {
  const items = products[cat];
  if (!Array.isArray(items)) throw new Error(`products.json: Kategorie "${cat}" fehlt`);
  const file = `${cat}.html`;
  let html = read(file);
  const title = html.match(/<title>([^<]*)<\/title>/)[1].replace(/&amp;/g, '&');
  const url = `${BASE}/${cat}`;

  html = replaceOnce(html, /<!-- PRODUKTE:START -->[\s\S]*?<!-- PRODUKTE:END -->/,
    `<!-- PRODUKTE:START -->\n${gridHtml(cat, items)}\n<!-- PRODUKTE:END -->`, `${file} Produktkarten`);
  if (cat !== 'angebote') {
    html = replaceOnce(html, /<span class="product-count">[^<]*<\/span>/,
      `<span class="product-count">${countText(items.length)}</span>`, `${file} Anzahl`);
  }
  // Leere Kategorien nicht in den Google-Index geben; sobald Produkte da sind, automatisch wieder.
  html = replaceOnce(html, /<meta name="robots" content="[^"]*">/,
    `<meta name="robots" content="${items.length ? 'index, follow' : 'noindex, follow'}">`, `${file} robots`);
  html = replaceOnce(html, JSONLD, jsonLd({
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage', '@id': url, url, name: title, inLanguage: 'de',
        about: { '@type': 'Thing', name: label },
        publisher: { '@id': `${BASE}/#laden` },
        mainEntity: {
          '@type': 'ItemList', numberOfItems: items.length,
          itemListElement: sortItems(items).map((p, i) => ({
            '@type': 'ListItem', position: i + 1, name: p.name.replace(/\s+/g, ' ').trim(), url: productMeta(cat, p).url,
          })),
        },
      },
      breadcrumb(['Startseite', `${BASE}/`], [label, url]),
    ],
  }), `${file} JSON-LD`);
  write(file, html);
  if (items.length) addUrl(url);
}

// Fertige Produktseiten: public/objekt/<id>.html, ausgeliefert unter /produkt?cat=…&id=… (next.config.mjs).
rmSync(join(PUBLIC, 'objekt'), { recursive: true, force: true });
mkdirSync(join(PUBLIC, 'objekt'));
const template = read('produkt.html');
let count = 0;
for (const [cat, label] of Object.entries(LABELS)) {
  for (const p of products[cat]) {
    if (!/^[a-z0-9]+$/i.test(p.id)) throw new Error(`Ungültige Produkt-ID: ${p.id}`);
    const m = productMeta(cat, p);
    const name = p.name.replace(/\s+/g, ' ').trim();
    let html = template;
    const swap = (pattern, value, what) => { html = replaceOnce(html, pattern, value, `produkt.html ${what}`); };
    swap(/<title>[^<]*<\/title>/, `<title>${esc(m.title)}</title>`, 'title');
    swap(/<meta name="description" content="[^"]*" \/>/, `<meta name="description" content="${esc(m.description)}" />`, 'description');
    swap(/<meta name="robots" content="[^"]*">/, `<meta name="robots" content="index, follow">
  <link rel="canonical" href="${esc(m.url)}">
  <meta property="og:type" content="website">
  <meta property="og:locale" content="de_DE">
  <meta property="og:site_name" content="Steinmetz Antiquitäten Hamburg">
  <meta property="og:url" content="${esc(m.url)}">
  <meta property="og:title" content="${esc(m.title)}">
  <meta property="og:description" content="${esc(m.description)}">
  <meta property="og:image" content="${esc(m.image)}">
  <meta name="twitter:card" content="summary_large_image">
  ${jsonLd({
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'ItemPage', '@id': m.url, url: m.url, name: m.title, description: m.description, inLanguage: 'de',
        ...(p.img && { primaryImageOfPage: { '@type': 'ImageObject', url: m.image } }),
        publisher: { '@id': `${BASE}/#laden` },
      },
      breadcrumb(['Startseite', `${BASE}/`], [label, `${BASE}/${cat}`], [name, m.url]),
    ],
  })}`, 'robots');
    swap(/<a href="#" id="breadcrumbCat">[^<]*<\/a>/, `<a href="${cat}" id="breadcrumbCat">${esc(label)}</a>`, 'Brotkrumen Kategorie');
    swap(/<span class="current" id="breadcrumbName">[^<]*<\/span>/, `<span class="current" id="breadcrumbName">${esc(name)}</span>`, 'Brotkrumen Name');
    swap(/<div id="productContent"><\/div>/, `<div id="productContent">${productHtml(cat, p)}</div>`, 'Inhalt');
    write(`objekt/${p.id}.html`, html);
    addUrl(m.url, p.img ? [m.image] : []);
    count += 1;
  }
}

addUrl(`${BASE}/kontakt`);
addUrl(`${BASE}/impressum`);

write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${urls.map(({ loc, images }) => `  <url><loc>${esc(loc)}</loc>${
  images.map((i) => `<image:image><image:loc>${esc(i)}</image:loc></image:image>`).join('')}</url>`).join('\n')}
</urlset>
`);

console.log(`SEO-Build: ${count} Produktseiten, ${urls.length} Sitemap-URLs`);
