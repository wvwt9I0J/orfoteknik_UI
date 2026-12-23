import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

const homePath = 'server/data/home.json';
const outputDir = path.join('public', 'images', 'products');
fs.mkdirSync(outputDir, { recursive: true });
const home = JSON.parse(fs.readFileSync(homePath, 'utf8'));
const products = [
  ...(home.featuredProducts || []),
  ...(home.productSections || []).flatMap((section) => section.products || []),
];
const sourcesByProduct = new Map();
const urls = new Set();

for (const product of products) {
  const images = (product.images || []).filter(Boolean);
  const primary = product.image || images[0] || '';
  sourcesByProduct.set(product, { images, primary });
  for (const url of [...images, primary]) {
    if (/^https?:\/\//.test(url)) urls.add(url);
  }
}

const assets = new Map();
const failures = [];
let cursor = 0;

async function optimize(url) {
  const hash = createHash('sha1').update(url).digest('hex').slice(0, 10);
  const base = `product-${hash}`;
  const sidecar = path.join(outputDir, `${base}.json`);
  if (fs.existsSync(sidecar)) return JSON.parse(fs.readFileSync(sidecar, 'utf8'));

  const response = await fetch(url, {
    headers: { 'User-Agent': 'SiteScope-DefensiveAuditor/1.0 (+respects-robots-txt)' },
    signal: AbortSignal.timeout(30_000),
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const buffer = Buffer.from(await response.arrayBuffer());
  const metadata = await sharp(buffer).metadata();
  if (!metadata.width || !metadata.height) throw new Error('Görsel boyutları okunamadı');

  const widths = [...new Set([
    ...[480, 800, 1200].filter((width) => width < metadata.width),
    ...(metadata.width <= 1200 ? [metadata.width] : [1200]),
  ])].sort((a, b) => a - b);
  const sources = [];
  for (const width of widths) {
    const filename = `${base}-${width}.webp`;
    await sharp(buffer)
      .resize({ width, withoutEnlargement: true })
      .webp({ quality: 82, effort: 4 })
      .toFile(path.join(outputDir, filename));
    sources.push(`/images/products/${filename} ${width}w`);
  }
  const fallbackWidth = widths.includes(800) ? 800 : widths[widths.length - 1];
  const asset = {
    path: `/images/products/${base}-${fallbackWidth}.webp`,
    srcSet: sources.join(', '),
    sizes: '(max-width: 560px) 50vw, (max-width: 900px) 33vw, 25vw',
    width: metadata.width,
    height: metadata.height,
  };
  fs.writeFileSync(sidecar, JSON.stringify(asset, null, 2) + '\n');
  return asset;
}

async function worker() {
  while (cursor < urls.size) {
    const url = [...urls][cursor++];
    try {
      assets.set(url, await optimize(url));
    } catch (error) {
      failures.push({ url, error: error instanceof Error ? error.message : String(error) });
    }
  }
}

await Promise.all(Array.from({ length: 4 }, () => worker()));

for (const product of products) {
  const { images, primary } = sourcesByProduct.get(product);
  if (images.length) product.images = images.map((url) => assets.get(url)?.path || url);
  const primaryAsset = assets.get(primary);
  if (primaryAsset) {
    product.image = primaryAsset.path;
    product.imageSrcSet = primaryAsset.srcSet;
    product.imageSizes = primaryAsset.sizes;
    product.imageWidth = primaryAsset.width;
    product.imageHeight = primaryAsset.height;
  } else if (primary && assets.has(primary)) {
    product.image = assets.get(primary).path;
  }
}

fs.writeFileSync(homePath, JSON.stringify(home, null, 2) + '\n');
console.log(JSON.stringify({ products: products.length, downloaded: assets.size, failures }, null, 2));
