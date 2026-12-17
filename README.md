# SandWorld

Mešanica **sand:box** (fizika peska, tekočin, ognja, eksplozij) in **WorldBox** (božja simulacija sveta, bitja, vasi, nesreče).
Igra je napisana v HTML5/JS in zapakirana v Android APK (WebView). APK se zgradi samodejno z GitHub Actions.

## Prenos
Najnovejši APK: `https://github.com/<uporabnik>/<repo>/releases/latest/download/SandWorld.apk`

## Novosti
- **Dva pogleda**: stranski (kot sand:box) in **ptičji pogled** (kot WorldBox) – preklopiš v meniju ali z gumbom 🏞️/🛰️
- **18 map** (9 za vsak pogled): otoki, ravnica, gore, puščava, led, vulkan, džungla, jame, peskovnik; otočje, celina, ravnica z reko, puščava, led, vulkan, džungla, ocean, travnik
- Pixel-art slikice za vse snovi, bitja in moči
- Močnejše eksplozije: udarni val, kraterji, dim, podori nepodprtih konstrukcij; bombe in atomsko lahko **napolniš** (drži prst, spusti za met)
- Nalagalni zaslon, nastavitev kakovosti (samodejno / hitro / srednje / lepo) in nadzor zmogljivosti proti trzanju

## Kaj je v igri
- 33 snovi: pesek, zemlja, sol, sneg, pepel, premog, smodnik, seme, voda, slana voda, olje, lava, kislina, nitro, kri, para, dim, plin, ogenj, kamen, les, deske, listje, trava, rastlina, kovina, steklo, led, zid, TNT, vrvica, praznina, klon
- Reakcije: lava + voda = kamen + para, ogenj gori les/olje/plin, kislina raztaplja, sol topi led, para se kondenzira v dež, drevesa rastejo iz semen, trava se širi ...
- Bitja: človek, vilinec, ork, pritlikavec, ovca, volk, riba – sekajo drevesa, gradijo hiše, se razmnožujejo, bojujejo, lovijo, se utopijo ali zgorijo
- Moči: dež, kisli dež, sneg, strela, meteor, tornado, potres, bomba, atomska bomba, črna luknja

## Zgradi sam
`gradle assembleRelease` (Android SDK + JDK 17) ali samo potisni na GitHub – workflow `Build APK` naredi Release z APK-jem.
Igro lahko preizkusiš tudi v brskalniku: odpri `app/src/main/assets/www/index.html`.

### Večji svetovi (novo)
- Svet je lahko do 4× širši od zaslona (stranski pogled) oziroma do 4× večji po ploščini (ptičji pogled). Velikost izbereš v meniju (»Velikost sveta«); privzeto je ×3.
- Premikanje pogleda: povleci z dvema prstoma, ali tapni ✋ in vleci z enim prstom. Mini zemljevid zgoraj desno prikazuje cel svet; tapni ali vleci po njem za skok.
- Generator map se prilagodi širini (več otokov, rek, vulkanov, jam, oaz in živali), simulacija poteka na celotnem svetu hkrati.
- Število celic je omejeno glede na izbrano kakovost, da igra ostane tekoča.

### Zoom, še večji svetovi, pošasti (novo)
- **Zoom**: stisk dveh prstov ali gumba ＋/－ (levo zgoraj). Približano (×2, ×3) so celice večje; oddaljeno (1:2, 1:3) se več celic strne v eno točko, bitja in hiše pa se narišejo kot jasni markerji, da se vidijo tudi od daleč.
- **Svetovi** do ~1,7 milijona celic (Majhen / Velik / Ogromen / Gigantski). Stranski pogled je zdaj tudi višji (več globine pod zemljo in več neba).
- **Aktivno okno**: simulacija teče s polno hitrostjo okoli kamere (do ~120k celic), daleč od kamere pa počasneje (po trakovih, vsak 4. okvir), zato je igra tekoča tudi v velikem svetu.
- **Globina**: v stranskem pogledu so trdne snovi globlje pod površjem temnejše, jame so svetlejše.
- **Pošasti** (zavihek »Pošasti«): Zombi (okuži; okuženi po smrti vstanejo kot zombiji, zombiji počasi gnijejo), Troll (močan, odbije žrtve, se hitro regenerira), Demon (odporen na ogenj/lavo, žrtve zagori). Pošasti napadajo vse razen svoje vrste in rib, torej tudi druga drugo.
- **Realističnejša bitja**: kritični zadetki, ranjenci šepajo in krvavijo, počasi okrevajo, okužba.
