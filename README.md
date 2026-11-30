# Leer-app — versie 0.4 (groep 3 en groep 5, vliegmissies en ontdekken)

Eerste werkende versie van de leer-app uit het ontwerpdocument (fase 7). Gewone HTML, CSS en JavaScript, zonder framework en zonder bouwstap: de bestanden werken zoals ze zijn.

## Wat zit erin

- **Ouder start:** bijnaam, groep 3 of 5, startpunt (net begonnen / halverwege / bijna volgende groep) en toestemming. Achter het ouderslot kun je van groep wisselen; de voortgang per groep blijft bewaard.
- **Maatje kiezen** (ster, robot of bolletje).
- **Thuisscherm** met eiland dat groeit (1 boom per 4 sterren) en het verzamelboek.
- **Rekenen groep 3**, 9 leerdoelen als ladder:
  tellen tot 10 → splitsen tot 10 → plus tot 10 → min tot 10 → plus tot 20 → min tot 20 → plus over de 10 → min over de 10 → getallen tot 100.
- **Rondje van 5 opgaven** met voorleesknop, hulpplaatje (vijf- en tienstructuur, getallenlijn, tientallen), hint en tweede kans.
- **Lezen groep 3**, 6 leerdoelen als ladder, los van de leesmethode:
  klanken hakken → klanken plakken → woord bij plaatje → rijmen → lange en lastige klanken (aa, oe, ui, ij…) → zinnetjes lezen. Met 18 eigen plaatjes in de papierstijl.
- **Rekenen groep 5**, 8 leerdoelen: tafels 1-5 en 10 → tafels 6-9 → delen → plus tot 100 → min tot 100 → klokkijken (hele, halve en kwartieren) → getallen tot 1000 → plus tot 1000.
- **Spelling groep 5**, 6 leerdoelen met zinnen: d of t aan het eind → ei of ij → au of ou → ng of nk → meervoud → -ig en -lijk.
- **Topografie groep 5: vliegmissies.** Een helikopter vliegt over de kaart naar waar je tikt, met een missie per rondje (postbode, pizzakoerier, dierenarts, feestvlucht). Met een brandstofmeter, een reeks (vanaf 3 op rij: turbo), wolken, een vliegspoor en een missierapport aan het eind. Geen tijdsdruk.
  - **Nederland**, 4 leerdoelen: provincies → hoofdsteden → bij welke provincie hoort deze hoofdstad → 30 grote steden.
  - **Europa**, 5 leerdoelen: bekende landen → alle 42 landen → welke vlag hoort bij het land → hoofdsteden → van welk land is deze vlag.
  - Fout geland? Dan zegt de app waar je landde en hoeveel kilometer dat van het goede antwoord is.
  - Inzoomen en schuiven met twee vingers, het scrollwiel of de knoppen + en −. Heel kleine landen hebben een rondje om op te tikken.
- **Ontdekken:** rustig provincies, steden, landen en vlaggen bekijken, zonder vragen. Tik iets aan en je hoort en ziet wat erbij hoort (hoofdstad, buren, hoe de vlag eruitziet). Namen kun je uitzetten om jezelf te testen. De app telt wat je al bekeken hebt.
- **Vaste niveauregel** (geen AI): 3 keer meteen goed op rij → stapje omhoog; 2 keer helemaal fout op rij → stapje terug. Op plek 4 van elk rondje een opgave van het vorige leerdoel.
- **Herhaling:** een opgave die twee keer fout ging komt na 1, 3 en 7 dagen terug.
- **Stickers** (3D, WebGL) met vaste, zichtbare regels: eerste rondje, 5 rondjes, 3 dagen, een leerdoel beheerst (8 van de laatste 10 meteen goed).
- **Ouderslot:** knop 3 seconden ingedrukt houden. Daarachter: voortgang per leerdoel, wat terugkomt, oefentijd per dag (10/15/20/30 min), voorlezen aan/uit, startpunt, bijnaam, kopie downloaden of naar klembord, alles verwijderen (met bevestiging).
- **Oefentijd:** is de ingestelde tijd op, dan verdwijnt "Nog een rondje" en toont het thuisscherm een rustige melding.
- **Offline:** service worker bewaart de app; voortgang staat in IndexedDB (met localStorage als reserve).

## Starten

```bash
npm start          # of: python3 -m http.server 8080
# open http://localhost:8080
```

Op de iPad: zet de bestanden op een webserver met **https** (nodig voor offline gebruik), open de pagina in Safari en kies *Deel → Zet op beginscherm*.

## Testen

```bash
npm test
```

De tests maken per leerdoel 5000 rekenopgaven en 3000 leesopgaven en controleren ze allemaal: klopt het antwoord, staat het precies één keer tussen de keuzes, past de opgave bij het leerdoel. Dat is laag 1 van de controle uit fase 5. Ook de niveauregel, de herhaling, de stickers en de tijdslimiet hebben tests.

## Bestanden

| Bestand | Wat |
|---|---|
| `index.html`, `manifest.webmanifest`, `sw.js` | De app, installeerbaar en offline |
| `js/rekenen-g3.js` | Leerdoelen, opgavevormen, hints, nakijken |
| `js/lezen-g3.js` | Leerdoelen lezen, woordkaarten met klanken, nakijken |
| `js/plaatjes.js` | Plaatjes bij de leesoefeningen |
| `js/rekenen-g5.js`, `js/spelling-g5.js` | Leerdoelen groep 5 |
| `js/kaart-nl.js` | Kaart van Nederland: provincies, 30 steden, afstanden |
| `js/topo-g5.js` | Leerdoelen topografie Nederland |
| `js/kaart-eu.js` | Kaart van Europa: 42 landen, hoofdsteden, buren |
| `js/europa.js` | Leerdoelen Europa: landen, hoofdsteden, vlaggen |
| `js/vlaggen.js` | De 42 vlaggen, zelf getekend |
| `js/kaart-ui.js` | Kaarten tekenen, helikopter, zoomen |
| `js/engine.js` | Niveauregel per vak, herhaling, sterren, stickers, oefentijd |
| `js/main.js` | Schermen en bediening |
| `js/store.js` | Opslag op het apparaat |
| `js/sticker.js` | 3D-sticker (WebGL-shader) |
| `js/visual.js` | Hulpplaatjes |
| `js/speech.js` | Voorlezen (tijdelijk met de stem van het apparaat) |
| `css/app.css` | Stijl C, met de plakregel |
| `tests/` | Automatische tests (`node --test`) |

## Bewust nog niet

- **Server en synchronisatie.** Alles staat alleen op het apparaat. Safari kan die opslag wissen; tot de server er is, kan de ouder een kopie bewaren. Een kopie terugzetten komt samen met de server.
- **Ingesproken audio.** Nu leest de stem van het apparaat voor; die verschilt per tablet.
- **De andere groepen en de schrijfles.**
- **Topografie later:** dorpen, meren en rivieren in Nederland, en de wereld (landen, hoofdsteden, vlaggen). Ministaatjes (Andorra, Liechtenstein, Monaco, San Marino, Vaticaanstad) zitten nog niet in Europa.
- **Klanken laten horen.** De stem van het apparaat spreekt losse klanken (mmm, aa) niet goed uit; dat komt met de ingesproken juf-stem.
- **Lettertypen offline:** Andika en Grandstander komen van Google Fonts en worden bij het eerste gebruik bewaard. Voor de echte versie zetten we ze bij de app zelf.

## Privacy

Geen tracking, geen analytics, geen reclame, geen verbindingen behalve Google Fonts. Bewaard wordt alleen: bijnaam, groep, maatje, instellingen, voortgang per leerdoel, de opgaven die terugkomen, sterren, stickers en oefenminuten per dag (laatste 60 dagen).

## Bronnen

Provinciegrenzen: CBS en Kadaster, via cartomap (provincie_2023), licentie CC BY 4.0. Vereenvoudigd voor de app.

Landsgrenzen Europa: Natural Earth (1:50 miljoen, publiek domein), vereenvoudigd. Grenzen zoals Nederland ze erkent: de Krim hoort bij Oekraïne, Noord-Cyprus bij Cyprus.

Vlaggen: zelf getekend; wapens en adelaars zijn vereenvoudigd.
