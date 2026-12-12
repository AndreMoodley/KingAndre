// Builds public/Andre_Moodley_Model_Book.pdf: cover, profile page with measurements, then one photograph per page
// in the same order as the website. US Letter, the site's off-white, Helvetica.
//
// Run from this folder:  npm install  then  node build-book.mjs
// To change the book, edit PROFILE, COVER or PAGES below and run it again.

import sharp from 'sharp';
import { PDFDocument, StandardFonts, rgb, setCharacterSpacing } from 'pdf-lib';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root = new URL('../public/', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const img = f => join(root, 'images', f);

const PROFILE = {
  name: 'ANDRE MOODLEY',
  line: 'CASUAL MENSWEAR  /  COMMERCIAL LIFESTYLE',
  stats: [
    ['HEIGHT', '6\'2"', '188 cm'],
    ['WEIGHT', '181 lb', '82 kg'],
    ['WAIST', '31"', '79 cm'],
    ['SHOE', '11.5', 'US'],
    ['HAIR', 'Black', ''],
    ['EYES', 'Dark brown', ''],
  ],
  base: ['Based in Kitchener, Ontario', 'Available across the Greater Toronto Area'],
  contact: ['a.moodley99@gmail.com', '647-916-6373', '@andremoodleyofficial'],
  portrait: '9113.webp',
};
// The cover photo and the part of it to use (left, top, width, height in source pixels).
const COVER = { file: '9106.webp', crop: { left: 290, top: 0, width: 720, height: 960 } };
// [file, title]: same selection and order as the website.
const PAGES = [
  // Selected work: dressed shots lead and recur through the casual ones
  ['9109.webp', 'Grand staircase'], ['9107.webp', 'Stone steps'], ['9112.webp', 'From above'],
  ['9106.webp', 'Gallery wall'], ['9108.webp', 'The lobby'], ['3517.jpg', 'Brickwork'],
  ['9110.webp', 'Night steps'], ['9105.webp', 'Garden atrium'], ['9111.webp', 'The terrace'],
  ['7923.jpg', 'The arcade'], ['9103.webp', 'Red rock'], ['3190.jpg', 'Spiral stair'],
  ['3391.jpg', 'Riverbank'], ['9102.webp', 'Industrial interior'], ['9113.webp', 'Gallery sofa'],
  ['3251.jpg', 'Doorway'], ['7990.jpg', 'In motion'],
  // Off duty: casual
  ['9104.webp', 'Canalside close-up'], ['9100.webp', 'Steel grid'], ['3200.jpg', 'The lounge'],
  ['3386.jpg', 'Sculpted wall'], ['3303.jpg', 'By the water'], ['9101.webp', 'Reclining portrait'],
];

const PAPER = rgb(0.970, 0.962, 0.948);
const INK = rgb(0.118, 0.106, 0.092);
const MUTED = rgb(0.36, 0.33, 0.29);
const RUST = rgb(0.52, 0.31, 0.23);
const W = 612, H = 792;

const doc = await PDFDocument.create();
doc.setTitle('Andre Moodley - Model Book');
doc.setAuthor('Andre Moodley');
doc.setSubject('Menswear and commercial lifestyle model, Kitchener and the Greater Toronto Area');
doc.setKeywords(['model', 'menswear', 'commercial', 'Kitchener', 'Toronto']);
const regular = await doc.embedFont(StandardFonts.Helvetica);
const bold = await doc.embedFont(StandardFonts.HelveticaBold);

// JPEG for the PDF, long side capped at 1900px (about 200 dpi at full page).
async function photo(file, crop) {
  let s = sharp(img(file)).rotate();
  if (crop) s = s.extract(crop);
  const buf = await s.resize({ width: 1900, height: 1900, fit: 'inside', withoutEnlargement: true })
    .jpeg({ quality: 86, mozjpeg: true }).toBuffer();
  return doc.embedJpg(buf);
}
function text(page, str, { x, y, size, font = regular, color = INK, spacing = 0, align = 'left' }) {
  const width = font.widthOfTextAtSize(str, size) + spacing * str.length;
  const left = align === 'right' ? x - width : align === 'center' ? x - width / 2 : x;
  page.pushOperators(setCharacterSpacing(spacing));
  page.drawText(str, { x: left, y, size, font, color });
  page.pushOperators(setCharacterSpacing(0));
  return width;
}
function newPage() {
  const page = doc.addPage([W, H]);
  page.drawRectangle({ x: 0, y: 0, width: W, height: H, color: PAPER });
  return page;
}
function footer(page, right) {
  text(page, PROFILE.name, { x: 31, y: 28, size: 8, font: bold, spacing: 1.6 });
  if (right) text(page, right.toUpperCase(), { x: W - 31, y: 28, size: 8, font: regular, color: MUTED, spacing: 1.6, align: 'right' });
}

// Cover
{
  const page = newPage();
  page.drawImage(await photo(COVER.file, COVER.crop), { x: 70, y: 128, width: 472, height: 630 });
  text(page, PROFILE.name, { x: 69, y: 72, size: 44, font: bold, spacing: 1 });
  text(page, PROFILE.line, { x: 71, y: 48, size: 10, color: MUTED, spacing: 2.2 });
}

// Profile
{
  const page = newPage();
  const portrait = await photo(PROFILE.portrait);
  page.drawImage(portrait, { x: 42, y: 300, width: 300, height: 400 });
  const x = 372;
  text(page, 'MODEL PROFILE', { x, y: 684, size: 8, font: bold, color: RUST, spacing: 2 });
  text(page, 'ANDRE', { x, y: 640, size: 30, font: bold, spacing: .6 });
  text(page, 'MOODLEY', { x, y: 608, size: 30, font: bold, spacing: .6 });
  let y = 560;
  for (const [label, value, unit] of PROFILE.stats) {
    page.drawLine({ start: { x, y: y + 22 }, end: { x: W - 42, y: y + 22 }, thickness: .5, color: rgb(.78, .77, .74) });
    text(page, label, { x, y: y + 6, size: 7, font: bold, color: RUST, spacing: 1.6 });
    const vw = text(page, value, { x: x + 74, y, size: 17, font: regular });
    if (unit) text(page, unit, { x: x + 80 + vw, y: y + 1, size: 9, color: MUTED });
    y -= 40;
  }
  page.drawLine({ start: { x, y: y + 22 }, end: { x: W - 42, y: y + 22 }, thickness: .5, color: rgb(.78, .77, .74) });

  text(page, 'LOCATION', { x: 42, y: 252, size: 8, font: bold, color: RUST, spacing: 2 });
  PROFILE.base.forEach((l, i) => text(page, l, { x: 42, y: 228 - i * 20, size: 13 }));
  text(page, 'BOOKINGS', { x: 330, y: 252, size: 8, font: bold, color: RUST, spacing: 2 });
  PROFILE.contact.forEach((l, i) => text(page, l, { x: 330, y: 228 - i * 20, size: 13 }));
  text(page, PROFILE.line, { x: 42, y: 120, size: 9, color: MUTED, spacing: 2 });
  footer(page, 'Profile');
}

// Photographs
for (const [n, [file, title]] of PAGES.entries()) {
  const page = newPage();
  const image = await photo(file);
  if (image.width > image.height) page.drawImage(image, { x: 29, y: 201, width: 554, height: 554 * image.height / image.width });
  else page.drawImage(image, { x: 42, y: 57, width: 528, height: 704 });
  footer(page, `${String(n + 1).padStart(2, '0')}  ${title}`);
  if (n === PAGES.length - 1)
    text(page, PROFILE.contact.join('  /  '), { x: W / 2, y: 28, size: 8, color: MUTED, align: 'center' });
}

const bytes = await doc.save();
writeFileSync(join(root, 'Andre_Moodley_Model_Book.pdf'), bytes);
console.log(`${doc.getPageCount()} pages, ${(bytes.length / 1048576).toFixed(1)} MB`);
