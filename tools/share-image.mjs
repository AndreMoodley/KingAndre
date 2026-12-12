// Makes public/images/share.jpg, the 1200x630 card shown when the site is shared (iMessage, WhatsApp, LinkedIn...).
// Photo on the left, name and details on the right in the site's colours.
//
// Run from this folder:  npm install  then  node share-image.mjs

import sharp from 'sharp';
import { join } from 'node:path';

const images = new URL('../public/images/', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const W = 1200, H = 630, PHOTO_W = 560;

// 9106 is 1280x960: take a portrait-shaped slice centred on the face.
const photo = await sharp(join(images, '9106.webp'))
  .extract({ left: 180, top: 0, width: 914, height: 960 })
  .resize(PHOTO_W, H, { fit: 'cover', position: 'top' })
  .toBuffer();

const text = `
<svg xmlns="http://www.w3.org/2000/svg" width="${W - PHOTO_W}" height="${H}">
  <style>
    .k { font: bold 15px Arial, sans-serif; letter-spacing: 3.3px; fill: #85503a; }
    .n { font: 92px Georgia, 'Times New Roman', serif; letter-spacing: -5px; fill: #20221e; }
    .i { font: italic 92px Georgia, 'Times New Roman', serif; letter-spacing: -5px; fill: #20221e; }
    .s { font: 23px Arial, sans-serif; fill: #50524b; }
    .t { font: bold 15px Arial, sans-serif; letter-spacing: 2.4px; fill: #20221e; }
    .d { fill: #a65036; }
  </style>
  <text x="64" y="132" class="k">PORTRAITS &amp; MENSWEAR</text>
  <text x="58" y="248" class="n">Andre</text>
  <text x="58" y="338" class="i">Moodley</text>
  <text x="64" y="404" class="s">Menswear &amp; commercial lifestyle model</text>
  <text x="64" y="436" class="s">Kitchener &amp; the Greater Toronto Area</text>
  <line x1="64" y1="492" x2="576" y2="492" stroke="#c8c6bd" stroke-width="1.5"/>
  <text x="64" y="532" class="t">6'2"  ·  WAIST 31  ·  SHOE 11.5</text>
  <text x="64" y="568" class="k">KINGANDRE.NETLIFY.APP</text>
</svg>`;

await sharp({ create: { width: W, height: H, channels: 3, background: '#f6f4ef' } })
  .composite([{ input: photo, left: 0, top: 0 }, { input: Buffer.from(text), left: PHOTO_W, top: 0 }])
  .jpeg({ quality: 84, mozjpeg: true })
  .toFile(join(images, 'share.jpg'))
  .then(i => console.log(`share.jpg ${i.width}x${i.height} ${Math.round(i.size / 1024)}KB`));
