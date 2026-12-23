import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const homePath = 'server/data/home.json';
const publicDir = 'public';
const outputDir = path.join(publicDir, 'images', 'optimized');
fs.rmSync(outputDir, { recursive: true, force: true });
fs.mkdirSync(outputDir, { recursive: true });
const home = JSON.parse(fs.readFileSync(homePath, 'utf8'));

const groups = [
  { key: 'hero', items: home.hero, sizes: '(max-width: 800px) 100vw, 58vw' },
  { key: 'themeBanners', items: home.themeBanners, sizes: '(max-width: 800px) 100vw, 33vw' },
  { key: 'banners', items: home.banners, sizes: '(max-width: 560px) 100vw, (max-width: 800px) 50vw, 33vw' },
  { key: 'shoppingBanners', items: home.shoppingBanners, sizes: '48px' },
];

let optimized = 0;
for (const group of groups) {
  for (const item of group.items || []) {
    if (!item.image?.startsWith('/images/')) continue;
    const input = path.join(publicDir, item.image);
    if (!fs.existsSync(input)) continue;
    const metadata = await sharp(input).metadata();
    if (!metadata.width || !metadata.height) continue;
    item.width = metadata.width;
    item.height = metadata.height;
    if (metadata.width < 240) continue;
    const base = path.basename(item.image, path.extname(item.image));
    const preferredWidths = group.key === 'hero' ? [160, 320, 480, 800, 1200, 1600] : [480, 800, 1200, 1600];
    const widths = [...new Set([
      ...preferredWidths.filter((width) => width < metadata.width),
      ...(metadata.width <= 1600 ? [metadata.width] : []),
    ])].sort((a, b) => a - b);
    if (!widths.length) widths.push(metadata.width);
    const sources = [];
    for (const width of widths) {
      const filename = `${base}-${width}.webp`;
      const output = path.join(outputDir, filename);
      await sharp(input)
        .resize({ width, withoutEnlargement: true })
        .webp({ quality: 82, effort: 4 })
        .toFile(output);
      sources.push(`/images/optimized/${filename} ${width}w`);
      optimized += 1;
    }
    item.srcSet = sources.join(', ');
    item.sizes = group.sizes;
  }
}

fs.writeFileSync(homePath, JSON.stringify(home, null, 2) + '\n');
console.log(JSON.stringify({ optimizedFiles: optimized, home: homePath }, null, 2));
