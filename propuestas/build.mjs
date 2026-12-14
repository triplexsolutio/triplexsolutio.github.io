import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { buildSync } from 'esbuild';
import { feature } from 'topojson-client';

process.chdir(fileURLToPath(new URL('./', import.meta.url)));
const read = file => readFileSync(file, 'utf8');

// Rasterize Natural Earth into a compact mask of evenly spaced points per parallel.
// The browser uses the same sampling order, so no GeoJSON or GIS library ships.
const atlas = JSON.parse(read('node_modules/world-atlas/land-50m.json'));
const polygons = feature(atlas, atlas.objects.land).features[0].geometry.coordinates;
const rows = 186;
const mask = [];
for (let row = 0; row < rows; row++) {
  const lat = (row + .5) * 180 / rows - 90;
  const cols = Math.round(2 * rows * Math.cos(lat * Math.PI / 180));
  const crossings = [];
  for (const polygon of polygons) for (const ring of polygon) {
    for (let i = 1; i < ring.length; i++) {
      const [x,y] = ring[i-1], [xx,yy] = ring[i];
      if ((y > lat) !== (yy > lat)) crossings.push(x + (lat-y)*(xx-x)/(yy-y));
    }
  }
  crossings.sort((a,b) => a-b);
  let k = 0;
  for (let col = 0; col < cols; col++) {
    const lon = (col + .5) * 360 / cols - 180;
    while (crossings[k] < lon) k++;
    mask.push(k % 2);
  }
}
const bits = Buffer.alloc(Math.ceil(mask.length/8));
mask.forEach((value,i) => bits[i>>3] |= value << (i%8));
const license = ['three','world-atlas'].map(pkg => read('node_modules/' + pkg + '/LICENSE')).join('\n');
buildSync({
  absWorkingDir: process.cwd(),
  entryPoints: ['globo.js'], bundle: true, minify: true, format: 'esm',
  define: { LAND: JSON.stringify(bits.toString('base64')), ROWS: String(rows) },
  banner: { js: '/*!\n' + license + '\n*/' }, outfile: '../art/globo.js'
});

// Keep the local comparator separate from the public build.
process.chdir('..');
await import('../build.mjs');
process.chdir('propuestas');
for (const dir of ['art','propuestas']) mkdirSync('preview/' + dir,{recursive:true});
const main = read('../dist/index.html');
for (const [, path] of main.matchAll(/(?:href|src)="(?!https:|mailto:|#)([^"?]+)/g)) {
  copyFileSync('../dist/' + path, 'preview/' + path);
}
for (const file of ['art/manrope.woff2','art/globo.js']) copyFileSync('../dist/'+file,'preview/'+file);
const original = main.replace(/^.*propuestas\/escena\.(css|js).*$/gm,'').replace(' data-mode="globo"','');
const orbit = main.replace('data-mode="globo"','data-mode="orbita"');
let comparator = read('comparar.html');
for (const [file,html] of [['index',main],['actual',original],['orbita',orbit]]) {
  writeFileSync('preview/' + file + '.html',html);
  const version = createHash('sha256').update(html).digest('hex').slice(0,12);
  comparator = comparator.replaceAll(file+'.html',file+'.html?v='+version);
}
writeFileSync('preview/comparar.html',comparator);
