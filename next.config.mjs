/** @type {import('next').NextConfig} */

// Alle Seiten außer der Startseite und der Verwaltung laufen unter einer
// sauberen URL ohne ".html" (z. B. /kommoden statt /kommoden.html).
const CLEAN_PAGES = [
  "kommoden", "lampen", "dekoration", "tische", "sitzmoebel",
  "sekretaere", "schraenke", "angebote", "kontakt", "impressum", "produkt",
];

// Adressen der früheren Website, die noch in Suchergebnissen stehen.
const OLD_URLS = {
  "/deckenampel": "/lampen",
  "/barockschrank-um-1790": "/schraenke",
  "/kleiner-schreibtisch": "/tische",
};

const cache = (value) => [{ key: "Cache-Control", value }];

const nextConfig = {
  images: {
    // Verkleinerte Bilder 31 Tage behalten, spart Kontingent bei Vercel.
    minimumCacheTTL: 2678400,
  },
  async headers() {
    return [
      // Dateinamen sind eindeutig (Hash bzw. Zeitstempel), Inhalte ändern sich nie.
      { source: "/images/products/:file*", headers: cache("public, max-age=31536000, immutable") },
      { source: "/fonts/:file*.woff2", headers: cache("public, max-age=31536000, immutable") },
      { source: "/images/kategorien/:file*", headers: cache("public, max-age=86400") },
      { source: "/admin.html", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
    ];
  },
  turbopack: {
    root: import.meta.dirname,
  },
  async redirects() {
    // Alte .html-URLs dauerhaft (308) auf die sauberen URLs umleiten,
    // damit bereits von Google indexierte/verlinkte Adressen nicht brechen.
    return [
      { source: "/index.html", destination: "/", permanent: true },
      ...Object.entries(OLD_URLS).map(([source, destination]) => ({ source, destination, permanent: true })),
      ...CLEAN_PAGES.map((page) => ({
        source: `/${page}.html`,
        destination: `/${page}`,
        permanent: true,
      })),
    ];
  },
  async rewrites() {
    // Next.js liefert Dateien aus public/ nicht automatisch für "/" aus —
    // ohne diese Regeln würden die eigentlichen .html-Dateien nicht unter
    // ihrer sauberen URL erscheinen.
    return [
      { source: "/", destination: "/index.html" },
      // Fertige Produktseiten aus tools/build-seo.mjs. Unbekannte oder
      // verkaufte IDs liefern eine echte 404-Seite (app/not-found.tsx).
      {
        source: "/produkt",
        has: [{ type: "query", key: "id", value: "(?<id>[a-zA-Z0-9]+)" }],
        destination: "/objekt/:id.html",
      },
      ...CLEAN_PAGES.map((page) => ({
        source: `/${page}`,
        destination: `/${page}.html`,
      })),
    ];
  },
};

export default nextConfig;
