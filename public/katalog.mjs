// Gemeinsame Bausteine für Produktkarten und Produktseiten.
// Wird vom Build (tools/build-seo.mjs) UND im Browser benutzt, damit beide dasselbe HTML erzeugen.

export const BASE = 'https://www.steinmetz-antiquitaeten.de';

export const LABELS = {
  kommoden: 'Kommoden', lampen: 'Lampen', dekoration: 'Dekoration', tische: 'Tische',
  sitzmoebel: 'Sitzmöbel', sekretaere: 'Sekretäre', schraenke: 'Schränke', angebote: 'Angebote',
};

const EAGER_COUNT = 3; // erste Reihe sofort laden, Rest per loading="lazy"

export function esc(s) {
  return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

const clean = (s) => String(s || '').replace(/\s+/g, ' ').trim();

// Verkleinerte WebP-Fassung über die Bildoptimierung von Next.js/Vercel.
const optimized = (img, w) => `/_next/image?url=${encodeURIComponent('/' + img)}&w=${w}&q=75`;

// Ohne Bildoptimierung (z. B. lokale Vorschau mit "npx serve public") lädt onerror das Original.
export function imgAttrs(img, widths, sizes) {
  const srcset = widths.map((w) => `${optimized(img, w)} ${w}w`).join(', ');
  return `src="${esc(img)}" srcset="${esc(srcset)}" sizes="${sizes}"`
    + ` onerror="this.onerror=null;this.removeAttribute('srcset')"`;
}

const PLACEHOLDER_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3">'
  + '<rect x="3" y="5" width="18" height="14" rx="1"/><circle cx="8.5" cy="10" r="1.5"/>'
  + '<path d="M21 15l-5-5-9 9"/></svg>';

const nameAndDesc = (p) => [clean(p.name), clean(p.desc)].filter(Boolean).join(', ');

export const altText = (cat, p) => `${nameAndDesc(p)} – ${LABELS[cat]}, Steinmetz Antiquitäten Hamburg`;

export const productPath = (cat, p) =>
  `produkt?cat=${encodeURIComponent(cat)}&id=${encodeURIComponent(p.id || '')}`;

// Produkte ohne Foto ans Ende, Reihenfolge sonst unverändert.
export const sortItems = (items) => items.slice().sort((a, b) => (a.img ? 0 : 1) - (b.img ? 0 : 1));

export const countText = (n) => (n === 1 ? '1 Objekt' : `${n} Objekte`);

export function gridHtml(cat, items) {
  if (!items.length) {
    return '<p class="product-grid-empty">Zurzeit ist hier nichts online. '
      + '<a href="kontakt">Fragen Sie mich gerne direkt</a>, in Hamburg und Ahrensfelde steht mehr, als Sie hier sehen.</p>';
  }
  return sortItems(items).map((p, i) => {
    const delay = ['', ' delay-1', ' delay-2'][i % 3];
    const image = p.img
      ? `<img class="product-card-img-inner" ${imgAttrs(p.img, [384, 640, 828], '(max-width: 768px) 50vw, 380px')} alt="${esc(altText(cat, p))}"`
        + ` loading="${i < EAGER_COUNT ? 'eager' : 'lazy'}" decoding="async" width="600" height="600">`
      : `<div class="product-card-img-inner product-card-placeholder">${PLACEHOLDER_SVG}<span>Foto folgt in Kürze</span></div>`;
    return `<a class="product-card fade-up${delay}" data-id="${esc(p.id)}" href="${esc(productPath(cat, p))}">`
      + `<div class="product-card-img">${image}</div>`
      + `<div class="product-card-info"><h3 class="product-card-name">${esc(clean(p.name))}</h3>`
      + `<p class="product-card-desc">${esc(clean(p.desc))}</p></div></a>`;
  }).join('\n');
}

export function productMeta(cat, p) {
  return {
    title: `${clean(p.name)} – ${LABELS[cat]} | Steinmetz Antiquitäten Hamburg`,
    description: `${nameAndDesc(p)}. Angeboten von Steinmetz Antiquitäten in Hamburg. Fragen Sie mich gerne nach Maßen, Zustand und Preis.`,
    url: `${BASE}/${productPath(cat, p)}`,
    image: p.img ? `${BASE}/${encodeURI(p.img)}` : `${BASE}/images/products/P1040460-0d2cd6bdfdda.jpg`,
  };
}

export function productHtml(cat, p) {
  const label = LABELS[cat];
  const image = p.img
    ? `<div class="product-image-box"><img ${imgAttrs(p.img, [640, 828, 1200], '(max-width: 768px) 100vw, 580px')} alt="${esc(altText(cat, p))}" loading="eager" fetchpriority="high" decoding="async"></div>`
    : `<div class="product-image-placeholder">${PLACEHOLDER_SVG}<span>Foto folgt in Kürze</span></div>`;
  const desc = clean(p.desc)
    ? `<p class="product-desc">${esc(clean(p.desc))}</p>`
    : '<p class="product-desc-empty">Keine weitere Beschreibung hinterlegt – gerne mehr Details auf Anfrage.</p>';
  return `<a href="${cat}" class="product-back">
      <svg viewBox="0 0 24 24"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
      Zurück zu ${esc(label)}
    </a>
    <div class="product-inner">
      <div class="product-image-frame">${image}</div>
      <div class="product-details">
        <span class="product-cat-label">${esc(label)}</span>
        <h1 class="product-title">${esc(clean(p.name))}</h1>
        ${desc}
        <hr class="product-divider">
        <div class="product-actions"><a href="kontakt" class="btn-gold-lg">Persönlich anfragen</a></div>
        <div class="product-note">
          <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
          <p>Antiquitäten sind Einzelstücke – bitte fragen Sie nach Verfügbarkeit, Maßen und Preis.</p>
        </div>
      </div>
    </div>`;
}

const loadProducts = () => fetch('./products.json?' + Date.now())
  .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))));

// Kategorieseite: Die Karten stehen schon im HTML. Nur falls products.json neuer ist, neu zeichnen.
export async function initCategory(cat) {
  const data = await loadProducts().catch(() => null);
  if (!data || !Array.isArray(data[cat])) return;
  const grid = document.getElementById('productGrid');
  const shown = [...grid.querySelectorAll('[data-id]')].map((el) => el.dataset.id).join();
  if (shown === sortItems(data[cat]).map((p) => p.id).join()) return;
  grid.innerHTML = gridHtml(cat, data[cat]);
  grid.querySelectorAll('.fade-up').forEach((el) => el.classList.add('visible'));
  const counter = document.querySelector('.product-count');
  if (counter) counter.textContent = countText(data[cat].length);
}

// Produktseite: Im Normalfall fertig vom Build. Nur die Vorlage produkt.html lädt noch per JavaScript.
export async function initProduct() {
  const box = document.getElementById('productContent');
  if (box.children.length) return;
  const params = new URLSearchParams(location.search);
  const cat = params.get('cat');
  const data = await loadProducts().catch(() => ({}));
  const p = LABELS[cat] && (data[cat] || []).find((x) => x.id === params.get('id'));
  if (!p) {
    box.innerHTML = `<div class="product-notfound"><h1>Objekt nicht gefunden</h1>
      <p>Dieses Stück ist nicht mehr verfügbar oder wurde bereits verkauft.</p>
      <a href="/" class="btn-gold-lg">Zur Startseite</a></div>`;
    return;
  }
  document.title = productMeta(cat, p).title;
  const crumb = document.getElementById('breadcrumbCat');
  crumb.textContent = LABELS[cat];
  crumb.href = cat;
  document.getElementById('breadcrumbName').textContent = clean(p.name);
  box.innerHTML = productHtml(cat, p);
}
