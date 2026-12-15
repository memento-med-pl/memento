# memento

Aplikacja dla studentów medycyny: nieobecności, punkty do zaliczenia (a wkrótce kalendarz).
Prowadzi Cię Kostek – mały szkielecik. Wszystko zapisuje się lokalnie na telefonie (SQLite), działa offline.

## Uruchomienie na iPhonie (Expo Go)

1. Na iPhonie zainstaluj **Expo Go** z App Store.
2. Na komputerze (Node.js 20+), w folderze projektu:

   ```bash
   npm install
   npx expo start
   ```

3. Zeskanuj kod QR z terminala **aparatem iPhone'a** → otworzy się w Expo Go.
   Telefon i komputer muszą być w tej samej sieci Wi-Fi (albo użyj `npx expo start --tunnel`).

## Testy i sprawdzanie typów

```bash
npm test
npm run typecheck
```

## Struktura

- `src/app/` – trasy Expo Router (cienkie pliki, wskazują na ekrany)
- `src/screens/` – ekrany: powitanie, ekran główny, kreator przedmiotu, szczegóły, ustawienia
- `src/components/` – UI; `components/kostek/` – awatar (`<Kostek mood="..." />`, renderer SVG wymienny na Rive)
- `src/lib/` – logika obliczeń i teksty Kostka (z testami w `lib/__tests__/`)
- `src/db/` – schemat SQLite z migracjami i zapis danych
- `src/theme/` – kolory, font Nunito, animacje (wyłączane przy „Ogranicz ruch”)
