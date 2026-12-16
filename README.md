# SandWorld

Mešanica **sand:box** (fizika peska, tekočin, ognja, eksplozij) in **WorldBox** (božja simulacija sveta, bitja, vasi, nesreče).
Igra je napisana v HTML5/JS in zapakirana v Android APK (WebView). APK se zgradi samodejno z GitHub Actions.

## Prenos
Najnovejši APK: `https://github.com/<uporabnik>/<repo>/releases/latest/download/SandWorld.apk`

## Kaj je v igri
- 33 snovi: pesek, zemlja, sol, sneg, pepel, premog, smodnik, seme, voda, slana voda, olje, lava, kislina, nitro, kri, para, dim, plin, ogenj, kamen, les, deske, listje, trava, rastlina, kovina, steklo, led, zid, TNT, vrvica, praznina, klon
- Reakcije: lava + voda = kamen + para, ogenj gori les/olje/plin, kislina raztaplja, sol topi led, para se kondenzira v dež, drevesa rastejo iz semen, trava se širi ...
- Bitja: človek, vilinec, ork, pritlikavec, ovca, volk, riba – sekajo drevesa, gradijo hiše, se razmnožujejo, bojujejo, lovijo, se utopijo ali zgorijo
- Moči: dež, kisli dež, sneg, strela, meteor, tornado, potres, bomba, atomska bomba, črna luknja

## Zgradi sam
`gradle assembleRelease` (Android SDK + JDK 17) ali samo potisni na GitHub – workflow `Build APK` naredi Release z APK-jem.
Igro lahko preizkusiš tudi v brskalniku: odpri `app/src/main/assets/www/index.html`.
