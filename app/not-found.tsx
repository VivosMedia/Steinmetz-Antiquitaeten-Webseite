const LINKS = [
  ["/kommoden", "Kommoden"], ["/schraenke", "Schränke"], ["/sekretaere", "Sekretäre"],
  ["/tische", "Tische"], ["/sitzmoebel", "Sitzmöbel"], ["/lampen", "Lampen"],
  ["/dekoration", "Dekoration"], ["/kontakt", "Kontakt"],
];

export default function NotFound() {
  return (
    <main style={{ maxWidth: 640, margin: "0 auto", padding: "96px 24px", textAlign: "center", fontFamily: "Georgia, serif", color: "#2C1810" }}>
      <title>Seite nicht gefunden | Steinmetz Antiquitäten Hamburg</title>
      <h1>Diese Seite gibt es nicht (mehr)</h1>
      <p>Vielleicht ist das Stück schon verkauft. Hier geht es weiter:</p>
      <p style={{ lineHeight: 2.2 }}>
        {LINKS.map(([href, label]) => (
          <a key={href} href={href} style={{ color: "#2C1810", margin: "0 10px" }}>{label}</a>
        ))}
      </p>
      <p><a href="/" style={{ color: "#2C1810" }}>Zur Startseite von Steinmetz Antiquitäten</a></p>
    </main>
  );
}
