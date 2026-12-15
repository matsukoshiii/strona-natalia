# mgr Natalia Szymala — wsparcie rodzica online

Strona docelowo pod adresem **https://zrozumiecdziecko.pl/** (hosting dhosting, Apache + PHP).
Podgląd statyczny: https://matsukoshiii.github.io/strona-natalia/ (na GitHub Pages formularze nie wysyłają wiadomości – brak PHP; strona pokazuje wtedy adres e-mail i telefon).

## Struktura

| Plik / folder | Opis |
|---|---|
| `index.html`, `style.css`, `script.js` | strona główna (bez zewnętrznych bibliotek, fontów z CDN i trackerów) |
| `polityka-prywatnosci.html` | polityka prywatności (RODO) dla formularzy |
| `404.html` | strona błędu |
| `api/send.php` | odbiór formularza kontaktowego i ankiety → e-mail do Natalii |
| `api/token.php` | jednorazowy podpisany token formularza (antyspam) |
| `api/lib.php`, `api/config.php` | logika wysyłki (SMTP lub `mail()`) i ustawienia |
| `api/config.local.example.php` | wzór pliku z hasłem SMTP (prawdziwy plik nie trafia do gita) |
| `api/data/` | sekret tokenów i licznik limitów – tworzone automatycznie, zablokowane dla przeglądarki |
| `.htaccess` | HTTPS, przekierowanie z www, nagłówki bezpieczeństwa, cache, kompresja |
| `robots.txt`, `sitemap.xml`, `assets/og-image.jpg` | SEO i podgląd przy udostępnianiu linku |
| `assets/fonts/` | czcionka Gelasio (OFL) dla nagłówków – ta sama co na ulotce |

## Wdrożenie na dhosting (krok po kroku)

1. **Domena i SSL** – podepnij `zrozumiecdziecko.pl` do hostingu i włącz darmowy certyfikat Let's Encrypt w panelu.
2. **Skrzynka nadawcy** – załóż w panelu skrzynkę `formularz@zrozumiecdziecko.pl` (z niej serwer wysyła wiadomości; odpowiedź trafia do osoby z formularza dzięki `Reply-To`).
3. **Pliki** – wgraj całą zawartość repozytorium (bez folderu `.git`) do katalogu domeny, np. `public_html/`.
4. **Hasło SMTP** – na serwerze skopiuj `api/config.local.example.php` jako `api/config.local.php` i wpisz serwer SMTP, port oraz hasło skrzynki z panelu dhosting. Bez tego pliku strona użyje funkcji `mail()` serwera (też działa, ale SMTP daje lepszą dostarczalność do Gmaila).
5. **Uprawnienia** – folder `api/data/` musi być zapisywalny przez PHP (domyślnie jest).
6. **DNS (zalecane)** – w panelu domeny włącz rekordy SPF i DKIM dla poczty dhosting, żeby wiadomości z formularza nie trafiały do spamu.
7. **Test** – wyślij formularz kontaktowy i ankietę ze strony; wiadomości powinny dotrzeć na `nataliaszymala1989@gmail.com`.

Adres odbiorcy, nadawcy i limity zmienisz w `api/config.php`.

## Formularze i ochrona przed spamem

- **Kontakt** (sekcja „Kontakt”) i **ankieta online** wysyłają wiadomość bezpośrednio na e-mail Natalii – bez otwierania programu pocztowego. Odpowiedzi nie są zapisywane na serwerze.
- Zabezpieczenia: jednorazowy token podpisany HMAC (wymaga JavaScript), minimalny czas wypełnienia (4 s), ukryte pole-pułapka, limit 3 wiadomości / 10 min i 10 / dobę z jednego IP (zapisywany tylko skrót IP), sprawdzanie domeny pochodzenia, odrzucanie treści z wieloma linkami, ochrona przed wstrzyknięciem nagłówków e-mail, limity długości pól.
- Ankietę nadal można wydrukować / zapisać jako PDF lub pobrać w TXT.

## Aktualizacja 15.12.2026

- Formularz kontaktowy wysyłany ze strony prosto na maila + wysyłka ankiety online do Natalii.
- Telefon **695 998 687** w górnym pasku, sekcji kontakt, oknie „Umów spotkanie” i stopce.
- Okno „Umów spotkanie”: telefon, e-mail, przejście do formularza, przypomnienie cen.
- Proces „Całe dziecko” w ofercie: spójne punkty (✓) i spójna gramatyka „Zauważ / Zrozum / Wspieraj” – zgodnie z ulotką.
- Nagłówki w czcionce Gelasio (jak na ulotce), hostowanej lokalnie.
- FAQ: zaktualizowane odpowiedzi o umawianiu i ankiecie, nowe pytanie o przebieg spotkań online (razem 9 pytań).
- Polityka prywatności, zgody przy formularzach, strona 404, `robots.txt`, `sitemap.xml`, dane strukturalne i podgląd linku (Open Graph).
- Poprawka: na telefonach ozdobny okrąg w sekcji „O mnie” poszerzał stronę (poziome przewijanie / pomniejszenie widoku).

## Weryfikacja

Lokalnie: `php -S 127.0.0.1:8765` w folderze projektu (z `api/config.local.php` wskazującym testowy serwer SMTP).
Sprawdzone w Chromium (1440 px i iPhone 13): wysyłka formularza i ankiety (treść, polskie znaki, `Reply-To`), komunikaty walidacji, limit wysyłek, pułapka, ponowne użycie tokenu, zbyt szybka wysyłka, linki w treści, próba wstrzyknięcia nagłówków, brak poziomego przewijania na 320–1920 px, brak błędów JavaScript.
Rzeczywistą dostarczalność do Gmaila trzeba sprawdzić po wdrożeniu na dhosting.
