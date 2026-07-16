# AS Adrian Stefańczyk — strona firmowa (wzór)

Statyczna strona wizytówka: montaż okien, drzwi, bram garażowych i rolet.
**Status: wzór demonstracyjny** — część danych to zaślepki (patrz niżej).

Stack: HTML5 · Tailwind CSS (build lokalny) · JavaScript (vanilla) · GSAP · AOS · Swiper · Font Awesome

---

## Uruchomienie lokalnie

```bash
npm install          # tylko przy pierwszym uruchomieniu
npx serve .          # http://localhost:3000
```

Podgląd nie wymaga budowania — `css/tailwind.css` jest w repo.

## Zmiany w stylach

Klasy Tailwind są kompilowane z `index.html` do `css/tailwind.css`.
Po zmianie klas w HTML lub w `css/tailwind.src.css`:

```bash
npm run build        # jednorazowo, minifikuje
npm run dev          # tryb watch podczas pracy
```

Potem **zacommituj `tailwind.css`** — Vercel nie buduje tego projektu.

## Deploy na Vercel

Wystarczy zaimportować repo — `vercel.json` ustawia wszystko sam:

```json
"buildCommand": ""      // pomija build (tailwind.css jest juz w repo)
"outputDirectory": "."  // strona jest w katalogu glownym, nie w /public
```

Bez tych dwóch linii Vercel wykrywa skrypt `build` w `package.json`,
uruchamia go, a potem szuka folderu `public` i przerywa deploy błędem
*„No Output Directory named public found"*.

Ustawienia w panelu Vercela zostaw domyślne — `vercel.json` ma pierwszeństwo.

## Struktura

Wszystkie pliki leżą płasko w jednym folderze — bez podkatalogów.

```
index.html          # cała treść i SEO (meta, Open Graph, Schema.org)
style.css           # autorskie: preloader, lightbox, masonry, animacje
tailwind.src.css    # źródło Tailwind (@layer base/components/utilities)
tailwind.css        # ZBUDOWANY plik — nie edytuj ręcznie
main.js             # moduły: navbar, lightbox, licznik, formularz, toast
hero-*.webp / .jpg  # zdjęcie hero w 4 szerokościach (640/960/1280/1920)
favicon.svg, favicon-32.png, apple-touch-icon.png, icon-192.png, icon-512.png
og-image.jpg        # miniatura do social media (1200×630)
site.webmanifest, robots.txt, sitemap.xml, vercel.json
```

Jedyny podkatalog to `node_modules/` — tworzy go `npm install`
i jest wykluczony z repo przez `.gitignore`.

---

## ⚠️ Do podmiany przed pokazaniem / publikacją

| Co | Gdzie | Obecnie |
|---|---|---|
| Telefon | `index.html`, 8 miejsc | `+48 000 000 000` |
| E-mail | `index.html` | `kontakt@as-stefanczyk.pl` |
| Domena | `index.html`, `sitemap.xml`, `robots.txt` | `as-stefanczyk.pl` (30 odwołań) |
| Kod pocztowy i współrzędne | Schema.org w `index.html` | zmyślone |
| Backend formularza | `main.js` → szukaj `TODO (backend)` | atrapa, nic nie wysyła |

### Opinie i oceny — świadoma decyzja przed publikacją

Opinie klientów w sekcji „Opinie" **są fikcyjne**, a w Schema.org siedzi
`aggregateRating` 5/5 z 6 opinii. Na wzorze to nie problem, ale przy publikacji
z prawdziwą firmą fikcyjne oceny łamią wytyczne Google dotyczące recenzji —
podmień na prawdziwe albo usuń blok `aggregateRating`.

Zdjęcia w galerii to stock z Unsplash (licencja darmowa), nie realne realizacje.

### Blokada indeksowania

`vercel.json` wysyła `X-Robots-Tag: noindex, nofollow` na **wszystkich** ścieżkach,
żeby wzór z zaślepkami nie trafił do Google.

**Wchodząc na produkcję: usuń nagłówek `X-Robots-Tag` z `vercel.json`**,
inaczej strona nigdy się nie zaindeksuje.

---

## Wynik Lighthouse (zmierzony, mobile)

| Kategoria | Wynik |
|---|---|
| Accessibility | 100 |
| Best Practices | 100 |
| SEO | 100 |
| Performance | 84 |

Performance ogranicza Font Awesome (plik ikon ~153 KB) i Google Fonts.
Bez Font Awesome: 91. Bez Font Awesome i fontów: 94. Podniesienie do 95+
wymaga subsetowania ikon i self-hostingu fontów — świadomie pominięte na wzorze.
