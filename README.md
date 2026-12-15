# memento

Aplikacja dla studentów medycyny: nieobecności, punkty do zaliczenia i kalendarz z odliczaniem dni.
Prowadzi Cię Kostek – mały szkielecik. Wszystko zapisuje się lokalnie (SQLite – na telefonie albo w przeglądarce), działa offline.

## Wersja webowa (główny sposób używania)

memento działa w przeglądarce, także w Safari na iPhonie. Można ją dodać do ekranu początkowego
(**Udostępnij → Do ekranu początkowego**) i wtedy wygląda jak zwykła aplikacja. Działa też bez internetu.
Dane zapisują się tylko w tej przeglądarce na danym urządzeniu.

Publikacja: GitHub Actions (`.github/workflows/deploy-web.yml`) buduje stronę i wrzuca ją na GitHub Pages
po każdym wypchnięciu na `main`. Wymaga publicznego repozytorium i ustawienia
**Settings → Pages → Source: GitHub Actions**.

Lokalnie (na komputerze z Node.js 20+):

```bash
npm install
npm run web          # podgląd z automatycznym odświeżaniem
npm run build:web    # gotowa strona w dist/ (EXPO_BASE_URL=/memento dla GitHub Pages)
```

Na innych hostingach (Netlify, Cloudflare Pages): komenda budowania `npm run build:web`, folder `dist`.

## Na telefonie przez Expo Go (opcjonalnie)

```bash
npx expo start
```

Zeskanuj kod QR aparatem iPhone'a (aplikacja Expo Go, ta sama sieć Wi-Fi).

## Testy i sprawdzanie typów

```bash
npm test
npm run typecheck
```

## Struktura

- `src/app/` – trasy Expo Router (cienkie pliki, wskazują na ekrany)
- `src/screens/` – ekrany: powitanie, przedmioty, kreator, szczegóły przedmiotu, kalendarz, wpis, ustawienia
- `src/components/` – UI; `components/kostek/` – awatar (`<Kostek mood="..." />`, renderer SVG wymienny na Rive)
- `src/lib/` – logika obliczeń i teksty Kostka (z testami w `lib/__tests__/`)
- `src/db/` – schemat SQLite z migracjami i zapis danych
- `src/services/` – powiadomienia (na telefonie)
- `src/theme/` – kolory, font Nunito, animacje (wyłączane przy „Ogranicz ruch”)
- `public/` + `scripts/build-web.js` – PWA: manifest, ikony, service worker (offline + baza w przeglądarce)
