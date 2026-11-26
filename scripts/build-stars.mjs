// Recorta el catálogo Yale Bright Star (BSC5, dominio público) a las estrellas que dibuja el mapa.
// Solo hace falta volver a ejecutarlo para cambiar el corte de magnitud:
//   1. descargar y descomprimir http://tdc-www.harvard.edu/catalogs/bsc5.dat.gz
//   2. node scripts/build-stars.mjs ruta/a/bsc5.dat
// La salida, public/data/stars-bright.bin, sí se versiona (el catálogo no) y usa el mismo formato
// binario que public/data/stars.bin (ver scripts/build-stars-faint.mjs).

import { readFileSync, writeFileSync } from 'node:fs';

const MAX_MAG = 6.5;
const OUT = 'public/data/stars-bright.bin';
const file = process.argv[2];
if (!file) throw new Error('Uso: node scripts/build-stars.mjs ruta/a/bsc5.dat');

const stars = [];
for (const line of readFileSync(file, 'latin1').split('\n')) {
  // Columnas del formato BSC5 (posiciones J2000): AR 76-83 (hhmmss.s), Dec 84-90 (±ddmmss), V 103-107, B−V 110-114.
  const ra = line.slice(75, 83);
  const mag = parseFloat(line.slice(102, 107));
  if (!ra.trim() || !(mag <= MAX_MAG)) continue; // sin posición: objetos retirados del catálogo
  const raDeg = (+ra.slice(0, 2) + +ra.slice(2, 4) / 60 + +ra.slice(4) / 3600) * 15;
  const dec = line.slice(83, 90);
  const decDeg = (dec[0] === '-' ? -1 : 1) * (+dec.slice(1, 3) + +dec.slice(3, 5) / 60 + +dec.slice(5, 7) / 3600);
  const bv = parseFloat(line.slice(109, 114));
  stars.push({ ra: raDeg, dec: decDeg, mag, bv: Number.isFinite(bv) ? bv : 0.6 });
}
stars.sort((a, b) => a.mag - b.mag);

const n = stars.length;
const buf = new ArrayBuffer(4 + 6 * n);
new DataView(buf).setUint32(0, n, true);
const ra = new Uint16Array(buf, 4, n);
const dec = new Uint16Array(buf, 4 + 2 * n, n);
const mag = new Int8Array(buf, 4 + 4 * n, n);
const bv = new Int8Array(buf, 4 + 5 * n, n);
stars.forEach((s, i) => {
  ra[i] = Math.round((s.ra / 360) * 65536) & 0xffff;
  dec[i] = Math.max(0, Math.min(65535, Math.round(((s.dec + 90) / 180) * 65535)));
  mag[i] = Math.max(-128, Math.min(127, Math.round(s.mag * 10)));
  bv[i] = Math.max(-128, Math.min(127, Math.round(s.bv * 10)));
});
writeFileSync(OUT, Buffer.from(buf));
console.log(`${n} estrellas (mag ≤ ${MAX_MAG}) → ${OUT} (${(buf.byteLength / 1024).toFixed(1)} KB)`);
