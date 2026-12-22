// Anatomix – startpunkt.
// Laddar three.js och avkodaren som moduler och sedan programmets filer i tur och ordning.
import * as THREE from '../lib/three.module.min.js';
import { MeshoptDecoder } from '../lib/meshopt_decoder.js';

window.THREE = THREE;
window.MeshoptDecoder = MeshoptDecoder;

const FILES = [
  'innehall', 'scen', 'laddning', 'synlighet', 'kamera',
  'ritning', 'navigering', 'granssnitt', 'kontroller', 'start',
];

await Promise.all(FILES.map(f => new Promise((ok, fail) => {
  const s = document.createElement('script');
  s.src = `js/${f}.js`;
  s.async = false;
  s.onload = ok;
  s.onerror = () => fail(new Error(`Kunde inte ladda js/${f}.js`));
  document.head.append(s);
})));
