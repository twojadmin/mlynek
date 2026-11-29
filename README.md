# Młynek

Gry w przeglądarce – młynek (Nine Men's Morris), szachy, go, wyścigi klocków i Kamień i Cegła – bez instalacji.

**Młynek** (`index.html`)
- 👥 **Dwóch graczy** na jednym urządzeniu
- 🤖 **Gra z komputerem** – poziom łatwy / średni / trudny, grasz białymi lub czarnymi
- 🌐 **Gra online** – jeden gracz tworzy pokój i wysyła link, drugi go otwiera

**Szachy** (`szachy.html`)
- 👥 dwóch graczy na jednym urządzeniu (z cofaniem i obracaniem planszy)
- 🌐 gra online przez link – ta sama baza i mechanizm pokojów co w młynku;
  propozycja remisu, poddanie się, zamiana kolorów w kolejnej partii
- zasady pilnuje biblioteka [chess.js](https://github.com/jhlywa/chess.js): roszada, bicie w przelocie,
  promocja, szach-mat, pat, remisy (powtórzenie, brak materiału, 50 ruchów)
- 🤖 gra z komputerem (`chess-ai.js`, Web Worker): alfa-beta z iteracyjnym pogłębianiem,
  poziomy łatwy / średni / trudny (do ok. 0,4 / 1,2 / 2,5 s na ruch)

**Go** (`go.html`)
- plansze 9×9, 13×13, 19×19; we dwoje na jednym urządzeniu lub online
- 🤖 gra z komputerem na planszy 9×9 (`go-ai.js`, Monte Carlo / UCT, Web Worker)
- zasady (`go-engine.js`): bicie, zakaz samobójstwa, ko, pasy; po dwóch pasach gra podpowiada
  martwe kamienie (losowe dogrywki), gracze mogą je poprawić; liczenie obszarowe z komi 7,5

**Wyścigi klocków** (`wyscigi.html`)
- 🏎️ wyścigi gokartów w świecie z bloków 3D (styl Minetest/Luanti), postacie z „klocków”
- 👤 jeden gracz z 0–4 przeciwnikami komputerowymi (poziom łatwy / średni / trudny)
- 👥 dwóch graczy na **podzielonym ekranie** (WASD + Spacja / strzałki + Enter), też z komputerem
- 🛣️ trzy rodzaje tras: 🔁 pętla z okrążeniami, 🅰️➡️🅱️ z punktu A do B (mapa z zaznaczonym startem i metą,
  długość krótka / średnia / długa) oraz ♾️ bez końca – droga powstaje na bieżąco w czasie jazdy
  (świat budowany w tle kawałkami i usuwany za graczem), punkty kontrolne dodają czas
- 🎲 losowy tor wybierany przed startem (podgląd, „Losuj inny tor”, numer toru = ten sam tor),
  kształt: łagodny / kręty / bardzo kręty, z bandami albo bez; świat: łąka, pustynia lub zima; 1–5 okrążeń
- 🚗 13 pojazdów: gokart, bolid, terenówka, traktor, auto sportowe, motocykl, radiowóz, ciężarówka,
  wóz strażacki, karetka, autobus, monster truck, skuter (radiowóz, wóz strażacki i karetka mają migające światła)
  (różna prędkość, przyspieszenie, jazda w terenie i masa); 14 postaci
- szybka jazda w stylu wyścigów ulicznych: drift (hamulec + skręt) daje krótkie turbo, smugi pędu,
  szersze tory i drobniejsze klocki świata
- 🗺️ widok 2D z góry (domyślny na telefonach, nie wymaga WebGL) albo 🧊 3D zza pojazdu
- przeszkody: kupki bloków, błoto, olej / lód, TNT, trampoliny; bonusy z kostek „?”:
  ⚡ turbo, 🛡️ tarcza, 🧨 TNT za sobą, 🦘 skok
- 🌐 gra online do 6 osób (każdy na swoim urządzeniu, link lub kod pokoju): gospodarz wybiera trasę
  i komputerowych przeciwników (liczy ich u siebie), każdy liczy swój pojazd i ~10×/s wysyła położenie
  przez Firebase (`races/<kod>`), auta innych są płynnie dorysowywane; wspólny start według zegara serwera,
  bonusy, TNT i meta przesyłane jako zdarzenia (`wyscigi-online.js`)
- przyciski dotykowe na telefonie/tablecie (osobne dla każdej połowy ekranu) i obsługa padów
- własny mały renderer WebGL (`wyscigi-render.js`), bez zewnętrznych bibliotek; tekstury 16×16
  rysowane w kodzie; gra nic nie zapisuje i nie łączy się z siecią

**Kamień i Cegła** (`kamien.html`)
- 🏰 oblężenie dwóch zamków z katapultami w czasie rzeczywistym, z fizyką ([Matter.js](https://github.com/liabru/matter-js)):
  mury z kamienia, cegły i drewna, pożary, wiatr, ludziki gaszące ogień i łatające wyrwy
- 👥 dwóch graczy na jednym urządzeniu (klawiatura albo przyciski dotykowe); ustawienia bitwy przed startem
- 🌐 gra online dla dwóch osób (`kamien-online.js`, `siege/<kod>` w bazie): gospodarz (Zamek Zachodni)
  liczy całą fizykę u siebie i ~8×/s wysyła stan bitwy (co 3 s pełny obraz bloków, w międzyczasie tylko zmiany
  i zdarzenia efektów); gość (Zamek Wschodni) rysuje go płynnie, efekty (pył, iskry, dźwięki) odtwarza u siebie
  i wysyła tylko swoje sterowanie; ok. 30 MB transferu na godzinę bitwy; gdy któryś gracz się rozłączy, bitwa czeka
- Matter.js i czcionki (Grenze Gotisch, Alegreya Sans, licencja OFL) są w `vendor/` – strona nie łączy się z CDN ani z Google Fonts

## Jak działa gra online

GitHub Pages hostuje tylko pliki statyczne, więc stan gry jest przechowywany w bazie
**Firebase Realtime Database** (Google, darmowy plan „Spark”):

1. Gospodarz klika „Utwórz pokój” – dostaje link `…/?pokoj=k7m2qx`, który wysyła znajomemu.
2. Obie przeglądarki czytają i zapisują `rooms/<kod-pokoju>` w bazie. Po każdym ruchu
   zapisywany jest cały stan planszy, a baza od razu powiadamia drugiego gracza.
3. Baza pamięta stan, więc odświeżenie strony czy chwilowy brak zasięgu nie kończą gry.
   Widać też, czy przeciwnik jest online.
4. Gdy gospodarz wyjdzie przez „Menu”, dane pokoju są usuwane z bazy.
5. Po każdej partii kolory się zamieniają.

Reguły bazy (`database.rules.json`, gałęzie `rooms` i `races`) pozwalają czytać i zapisywać tylko pojedynczy pokój
o znanym kodzie, w ściśle określonym formacie i rozmiarze – nie da się przejrzeć listy
pokojów ani zapisać w bazie innych danych.

## Konfiguracja Firebase (jednorazowo, ok. 10 minut)

1. Wejdź na <https://console.firebase.google.com> i utwórz projekt (np. „mlynek”).
   Google Analytics możesz wyłączyć – gra go nie używa.
2. W menu po lewej wybierz **Realtime Database** → **Utwórz bazę danych**.
   - Lokalizacja: **Belgia (europe-west1)** – dane zostaną w UE (tak opisuje to polityka prywatności).
   - Tryb: **zablokowany** (locked mode).
3. W zakładce **Reguły** zastąp treść zawartością pliku `database.rules.json` i kliknij **Opublikuj**.
4. W zakładce **Dane** skopiuj adres bazy, np.
   `https://mlynek-12345-default-rtdb.europe-west1.firebasedatabase.app`,
   i wpisz go w `firebase-config.js` w polu `databaseURL`.

Nie trzeba rejestrować aplikacji, podawać karty płatniczej ani klucza API. Adres bazy nie jest
tajny – bezpieczeństwo zapewniają reguły.

Limity darmowego planu: 100 jednoczesnych połączeń (ok. 50 gier naraz), 1 GB danych,
10 GB transferu miesięcznie. Pokój zajmuje ok. 0,5 KB.

## Panel administratora i sprzątanie pokojów

Pokoje porzucone bez wyjścia przez „Menu” zostają w bazie. Usuwa się je w ukrytym panelu
`admin.html` – wejście: **5 razy stuknij w tytuł „Młynek”** na stronie gry (albo dodaj
`admin.html` do zakładek). Panel pokazuje liczbę pokojów i ma przyciski „Usuń pokoje bez ruchu
od ponad 7 dni” oraz „Usuń wszystkie pokoje”. Polityka prywatności obiecuje usuwanie
**nie rzadziej niż raz w miesiącu**.

Ukryty link to tylko wygoda – dostęp chroni logowanie: reguły bazy pozwalają przeglądać
i kasować pokoje wyłącznie kontu administratora (UID w `database.rules.json`).
Sesja jest trzymana tylko w pamięci karty, panel nic nie zapisuje w przeglądarce.

Jednorazowa konfiguracja w konsoli Firebase:
1. **Authentication** → Rozpocznij → **Metoda logowania**: włącz **E-mail/hasło**.
2. **Authentication** → **Użytkownicy** → Dodaj użytkownika: Twój e-mail i silne hasło.
   Skopiuj **UID** z tabeli użytkowników.
3. **Authentication** → **Ustawienia** → Działania użytkowników: wyłącz tworzenie kont
   (rejestrację), żeby nikt inny nie mógł założyć konta.
4. ⚙️ **Ustawienia projektu** → Twoje aplikacje → dodaj aplikację **internetową** (`</>`)
   i skopiuj `apiKey` (bez konfigurowania Hostingu). Wpisz go w `firebase-config.js`.
5. W `database.rules.json` wpisz UID administratora (2 miejsca; teraz jest tam UID właściciela) i wklej reguły
   w konsoli: Realtime Database → **Reguły** → Opublikuj.

## Testowanie lokalne

`firebase.json` konfiguruje emulatory bazy i logowania (`npx firebase-tools emulators:start --only database,auth`,
porty 9100 i 9099). Stronę można skierować na emulator, ustawiając przed `firebase-config.js`:
`window.MLYNEK_FIREBASE = { databaseURL: 'https://demo-mlynek-default-rtdb.firebaseio.com', emulator: { host: '127.0.0.1', port: 9100 } }`.

## Publikacja na GitHub Pages

Settings → Pages → *Build and deployment* → Source: **Deploy from a branch** →
Branch: `main`, folder `/ (root)` → Save. Po chwili gra będzie pod adresem
`https://<użytkownik>.github.io/mlynek/`.

## Pliki

- `index.html` – młynek: interfejs, rysowanie planszy
- `szachy.html` – szachy: interfejs i obsługa ruchów; `chess-ai.js` – komputer
- `go.html` – go: interfejs; `go-engine.js` – zasady; `go-ai.js` – komputer i podpowiedź martwych kamieni
- `wyscigi.html` – wyścigi: menu i interfejs; `wyscigi.js` – tor, świat, fizyka, komputer, podzielony ekran;
  `wyscigi-render.js` – tekstury, postacie, budowanie siatek z bloków, WebGL
- `wyscigi-online.js` – pokoje wyścigów online (Firebase, do 6 graczy)
- `online.js` – wspólna obsługa gry online (pokoje w Firebase) dla wszystkich gier
- `prawne.html` – regulamin, polityka prywatności (RODO), licencje
- `engine.js` – zasady gry i AI (negamax z cięciami alfa‑beta, iteracyjne pogłębianie)
- `firebase-config.js` – adres bazy Firebase
- `database.rules.json` – reguły bezpieczeństwa bazy
- `admin.html` – ukryty panel administratora (usuwanie starych pokojów, także `races/` i `siege/`)
- `kamien.html` + `kamien-online.js` – Kamień i Cegła; `vendor/matter.min.js` – Matter.js 0.19.0 (MIT), `vendor/fonts/` – czcionki (OFL)
- `vendor/firebase-db.min.js` – Firebase JS SDK 11.10.0 (tylko baza danych, licencja Apache 2.0),
  zbudowany przez `tools/firebase-bundle` z wyłączonym zapisem „heartbeat” w przeglądarce
- `vendor/chess.min.js` – chess.js 1.4.0 (licencja BSD 2-Clause), budowany przez `tools/chess-bundle`
- `vendor/firebase-admin.min.js` – to samo + logowanie (Firebase Auth), wczytywane tylko w panelu administratora
