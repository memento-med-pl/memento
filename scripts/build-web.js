// Buduje wersję webową (PWA) do folderu dist/:
//   npm run build:web                      – strona w katalogu głównym domeny
//   EXPO_BASE_URL=/memento npm run build:web – np. GitHub Pages: https://<login>.github.io/memento/
//
// Po eksporcie Expo dopisuje: manifest (instalacja na ekranie początkowym), ikony,
// service worker (offline + nagłówki dla bazy SQLite) i 404.html (odświeżanie podstron).

const { execSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const dist = path.join(root, 'dist');
const base = (process.env.EXPO_BASE_URL || '').replace(/\/$/, '');

execSync('npx expo export --platform web --clear', { cwd: root, stdio: 'inherit', env: process.env });

const indexPath = path.join(dist, 'index.html');
let html = fs.readFileSync(indexPath, 'utf8');

// 1) Skrypty aplikacji ładujemy dopiero, gdy strona ma „cross-origin isolation”
//    (wymaga tego baza danych w przeglądarce).
const scripts = [];
html = html.replace(/<script src="([^"]+)" defer><\/script>/g, (_, src) => {
  scripts.push(src);
  return '';
});
if (scripts.length === 0) throw new Error('Nie znaleziono skryptów aplikacji w index.html');

const loader = `<script>
(function () {
  var base = ${JSON.stringify(base)};
  var scripts = ${JSON.stringify(scripts)};
  var started = false;
  function start() {
    if (started) return;
    started = true;
    scripts.forEach(function (src) {
      var s = document.createElement('script');
      s.src = src;
      s.async = false;
      document.body.appendChild(s);
    });
  }
  if (window.crossOriginIsolated) {
    sessionStorage.removeItem('memento-coi');
    start();
  }
  if (!('serviceWorker' in navigator)) return start();
  navigator.serviceWorker
    .register(base + '/sw.js', { scope: base + '/' })
    .then(function () {
      if (started) return;
      return navigator.serviceWorker.ready.then(function () {
        if (sessionStorage.getItem('memento-coi') !== '1') {
          sessionStorage.setItem('memento-coi', '1');
          location.reload();
        } else {
          start();
        }
      });
    })
    .catch(start);
})();
</script>`;

// 2) Metadane PWA.
const head = `
  <link rel="manifest" href="${base}/manifest.webmanifest" />
  <link rel="apple-touch-icon" href="${base}/apple-touch-icon.png" />
  <meta name="apple-mobile-web-app-capable" content="yes" />
  <meta name="mobile-web-app-capable" content="yes" />
  <meta name="apple-mobile-web-app-title" content="memento" />
  <meta name="apple-mobile-web-app-status-bar-style" content="default" />
  <meta name="description" content="Nieobecności, punkty i kalendarz na studiach medycznych – z Kostkiem." />
`;
html = html
  .replace('shrink-to-fit=no', 'shrink-to-fit=no, viewport-fit=cover')
  .replace('<meta httpEquiv="X-UA-Compatible" content="IE=edge" />', '')
  .replace('</head>', `${head}</head>`)
  .replace('</body>', `${loader}\n</body>`);
fs.writeFileSync(indexPath, html);
// GitHub Pages: nieznane adresy (np. /subject/3 po odświeżeniu) dostają 404.html = aplikacja.
fs.writeFileSync(path.join(dist, '404.html'), html);
// GitHub Pages pomija foldery zaczynające się od „_” (np. _expo) bez tego pliku.
fs.writeFileSync(path.join(dist, '.nojekyll'), '');

const manifest = {
  name: 'memento',
  short_name: 'memento',
  description: 'Nieobecności, punkty i kalendarz na studiach medycznych – z Kostkiem.',
  lang: 'pl',
  start_url: `${base}/`,
  scope: `${base}/`,
  display: 'standalone',
  background_color: '#F7F6FB',
  theme_color: '#6D5DFC',
  icons: [
    { src: `${base}/icon-192.png`, sizes: '192x192', type: 'image/png' },
    { src: `${base}/icon-512.png`, sizes: '512x512', type: 'image/png' },
    { src: `${base}/icon-512.png`, sizes: '512x512', type: 'image/png', purpose: 'maskable' },
  ],
};
fs.writeFileSync(path.join(dist, 'manifest.webmanifest'), JSON.stringify(manifest, null, 2));

// Nowa wersja service workera przy każdym buildzie = świeża pamięć offline.
const swPath = path.join(dist, 'sw.js');
fs.writeFileSync(swPath, fs.readFileSync(swPath, 'utf8').replace("'memento-v1'", `'memento-${Date.now()}'`));

console.log(`\n✓ Wersja webowa gotowa w dist/ (ścieżka bazowa: "${base || '/'}")`);
