import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

/** Compress marketing JPEGs in-place for faster loads (run: node scripts/compress-imagery.mjs). */
const dir = path.resolve('public/imagery');
const inputs = [
  { file: 'hero-exam-desk.jpg', width: 1600, quality: 72 },
  { file: 'gold-standard-seal.jpg', width: 800, quality: 78 },
];

for (const item of inputs) {
  const src = path.join(dir, item.file);
  if (!fs.existsSync(src)) continue;
  const buf = await sharp(src)
    .rotate()
    .resize({ width: item.width, withoutEnlargement: true })
    .jpeg({ quality: item.quality, mozjpeg: true })
    .toBuffer();
  fs.writeFileSync(src, buf);
  console.log(`compressed ${item.file} → ${(buf.length / 1024).toFixed(0)} KB`);
}

const ogSrc = path.join(dir, 'hero-exam-desk.jpg');
if (fs.existsSync(ogSrc)) {
  const og = await sharp(ogSrc)
    .resize({ width: 1200, height: 630, fit: 'cover' })
    .jpeg({ quality: 75, mozjpeg: true })
    .toBuffer();
  fs.writeFileSync(path.join(dir, 'og-cover.jpg'), og);
  console.log(`wrote og-cover.jpg → ${(og.length / 1024).toFixed(0)} KB`);
}
