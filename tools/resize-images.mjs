// Makes web-sized copies of the photos the site uses.
//   public/images/800/<name>.webp   grid and strip thumbnails, 800px wide
//   public/images/1600/<name>.webp  features, hero and the viewer, longest side up to 1600px (never enlarged)
// and prints each file's real size for the width/height and srcset attributes in index.html.
//
// Run from this folder:  npm install  then  node resize-images.mjs
// Add a new photo by putting the original in public/images and adding its file name below.

import sharp from 'sharp';
import { mkdir } from 'node:fs/promises';
import { join, parse } from 'node:path';

const used = [
  '3190.jpg', '3200.jpg', '3251.jpg', '3303.jpg', '3386.jpg', '3391.jpg', '3517.jpg', '7923.jpg', '7990.jpg',
  '9100.webp', '9101.webp', '9102.webp', '9103.webp', '9104.webp', '9105.webp', '9106.webp', '9107.webp',
  '9108.webp', '9109.webp', '9110.webp', '9111.webp', '9112.webp', '9113.webp',
];

const dir = new URL('../public/images/', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
for (const w of [800, 1600]) await mkdir(join(dir, String(w)), { recursive: true });

for (const file of used) {
  const { name } = parse(file);
  const out = {};
  for (const [w, q] of [[800, 78], [1600, 82]]) {
    const info = await sharp(join(dir, file)).rotate()
      .resize(w === 800 ? { width: 800, withoutEnlargement: true } : { width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: q, effort: 5 })
      .toFile(join(dir, String(w), name + '.webp'));
    out[w] = `${info.width}x${info.height} ${Math.round(info.size / 1024)}KB`;
  }
  console.log(name.padEnd(6), '800:', out[800].padEnd(16), '1600:', out[1600]);
}
