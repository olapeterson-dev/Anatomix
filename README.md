# Anatomix

Interaktiv 3D-atlas över människokroppen (svenska och latin). Vanlig HTML, CSS och JavaScript, utan byggsteg.

## Kör lokalt

Sidan hämtar sina filer med `fetch`, så den behöver en lokal webbserver: *Live Server* i VS Code (högerklicka på `index.html` → **Open with Live Server**) eller `npx serve .` i terminalen.

## Lägg ut på GitHub Pages

Lägg filerna i repot och välj *Settings → Pages → Deploy from a branch* (main, / root). Inget mer behövs.

## Struktur

```
index.html          sidans HTML
css/style.css       allt utseende
js/main.js          startpunkt: laddar three.js och filerna nedan i ordning
js/innehall.js      system, regioner, nervnamn, sökord, färger
js/scen.js          tillstånd, 3D-scen och shaders (inkl. man/kvinna i warp)
js/laddning.js      hämtar och bygger 3D-modellerna
js/synlighet.js     vad som syns, tonas ned eller markeras
js/kamera.js        kamera och mjuka förflyttningar
js/ritning.js       ritning, klick-träffar och etiketter
js/navigering.js    zoom mellan kroppsdelar, val av delar, man/kvinna
js/granssnitt.js    menyer, brödsmulor, infopanel
js/kontroller.js    fri rörelse, höjdreglage, sökning, mus och pekskärm
js/start.js         startar sidan
lib/                three.js 0.170.0 och meshoptimizers avkodare (MIT)
data/atlas.json     namn, latin, beskrivningar, funktion, ursprung, fäste, nerv
data/*.bin          3D-modellerna per system (komprimerade)
```

Filerna i `js/` delar på samma globala variabler och måste laddas i den ordning som står i `js/main.js`. Lägger du till en fil, skriv in den i listan där.

Var försiktig med shaderkoden i `js/scen.js`: funktionen `warp` finns både i shadern och i JavaScript och måste stämma överens.

## Licens för modelldata

3D-formerna kommer från Z-Anatomy, som bygger på BodyParts3D (© The Database Center for Life Science), CC BY-SA 4.0. Källorna anges under "Om modellen".
