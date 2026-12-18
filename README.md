# Anatomix

Interaktiv 3D-atlas över människokroppen (svenska och latin).

## Kör lokalt

Sidan hämtar sina modellfiler med `fetch`, så den måste köras via en lokal webbserver. Att dubbelklicka på `index.html` fungerar inte.

**I VS Code:** installera tillägget *Live Server* (Ritwick Dey), högerklicka på `index.html` och välj **Open with Live Server**.

**Eller i terminalen:**

```
npx serve .
```

och öppna adressen som visas, till exempel http://localhost:3000.

## Filer

- `index.html` – sidans struktur
- `app.css` – utseende
- `app.js` – 3D-visning, navigering, sök och all text om regionerna
- `three.module.min.js` – three.js 0.170.0 (MIT-licens)
- `data/atlas.json` – namn, latin, beskrivningar, funktion, ursprung, fäste och nerv för alla delar
- `data/*.json` – 3D-modellerna per system (komprimerade)

## Licens för modelldata

3D-formerna kommer från Z-Anatomy, som bygger på BodyParts3D (© The Database Center for Life Science), licens CC BY-SA 4.0. Källorna måste anges om sidan publiceras eller används i en app. Det görs redan under "Om modellen".
