import fs from 'node:fs';
import path from 'node:path';

const sourceDir = process.argv[2] || './capture';
const outFile = process.argv[3] || 'server/data/catalog.json';
const homeFile = 'server/data/home.json';

const read = (file) => fs.readFileSync(file, 'utf8');
const home = fs.existsSync(homeFile) ? JSON.parse(read(homeFile)) : { categories: [], featuredProducts: [] };
const categoryTitles = new Map(home.categories.map((item) => [item.slug, item.title]));
const productTitles = new Map(home.featuredProducts.map((item) => [item.slug, item.title]));
const products = new Map();
const categories = new Map();
const staticPages = new Map();
const productSlugs = new Set();
const categorySlugs = new Set();

const slugFromUrl = (url, kind) => {
  try {
    const pathname = new URL(url).pathname;
    const parts = pathname.split('/').filter(Boolean);
    const index = parts.lastIndexOf(kind);
    return index >= 0 ? parts[index + 1] || '' : '';
  } catch {
    return '';
  }
};

const addProduct = (url, images = [], lastmod = '') => {
  const slug = slugFromUrl(url, 'urun');
  if (!slug || !productSlugs.has(slug)) return;
  const current = products.get(slug) || { slug, url, images: [], lastmod: '', title: productTitles.get(slug) || '' };
  current.url = url;
  current.lastmod = lastmod || current.lastmod;
  current.title = current.title || productTitles.get(slug) || '';
  current.images = [...new Set([...current.images, ...images])];
  products.set(slug, current);
};

const addCategory = (url, lastmod = '') => {
  const slug = slugFromUrl(url, 'kategori');
  if (!slug || !categorySlugs.has(slug)) return;
  const current = categories.get(slug) || { slug, url, lastmod: '', title: categoryTitles.get(slug) || '' };
  current.url = url;
  current.lastmod = lastmod || current.lastmod;
  current.title = current.title || categoryTitles.get(slug) || '';
  categories.set(slug, current);
};

const files = fs.readdirSync(sourceDir).filter((file) => /^sitemap-.*\.xml$/.test(file)).sort();

// Product and category sitemaps are the authoritative scope. Image sitemaps
// can contain additional campaign URLs, so they only enrich listed pages.
for (const file of files) {
  if (/image/i.test(file)) continue;
  const isProduct = file.startsWith('sitemap-product');
  const isCategory = file.startsWith('sitemap-category');
  if (!isProduct && !isCategory) continue;
  const xml = read(path.join(sourceDir, file));
  for (const match of xml.matchAll(/<url\b[^>]*>([\s\S]*?)<\/url>/g)) {
    const pageLoc = [...match[1].matchAll(/<loc>([\s\S]*?)<\/loc>/g)]
      .map((item) => item[1].trim())
      .find((url) => !url.includes('/idea/'));
    if (!pageLoc) continue;
    if (isProduct) productSlugs.add(slugFromUrl(pageLoc, 'urun'));
    if (isCategory) categorySlugs.add(slugFromUrl(pageLoc, 'kategori'));
  }
}

for (const file of files) {
  const xml = read(path.join(sourceDir, file));
  const isImage = /image/i.test(file);
  const isProduct = file.startsWith('sitemap-product') && !isImage;
  const isCategory = file.startsWith('sitemap-category') && !isImage;
  const isStatic = /static/i.test(file);
  for (const match of xml.matchAll(/<url\b[^>]*>([\s\S]*?)<\/url>/g)) {
    const block = match[1];
    const pageLoc = [...block.matchAll(/<loc>([\s\S]*?)<\/loc>/g)]
      .map((item) => item[1].trim())
      .find((url) => !url.includes('/idea/'));
    if (!pageLoc) continue;
    const lastmod = block.match(/<lastmod>([\s\S]*?)<\/lastmod>/)?.[1].trim() || '';
    if (isImage) {
      const images = [...block.matchAll(/<image:loc>([\s\S]*?)<\/image:loc>/g)].map((item) => item[1].trim());
      if (pageLoc.includes('/urun/')) addProduct(pageLoc, images, lastmod);
      else if (pageLoc.includes('/kategori/')) addCategory(pageLoc, lastmod);
    } else if (isProduct) {
      addProduct(pageLoc, [], lastmod);
    } else if (isCategory) {
      addCategory(pageLoc, lastmod);
    } else if (isStatic) {
      staticPages.set(pageLoc, { url: pageLoc, lastmod });
    }
  }
}

for (const item of home.featuredProducts || []) {
  const product = products.get(item.slug);
  if (!product) continue;
  product.title = product.title || item.title || '';
  product.price = product.price || item.price || '';
  product.oldPrice = product.oldPrice || item.oldPrice || '';
  product.brand = product.brand || item.brand || '';
  product.images = [...new Set([...(product.images || []), ...(item.images || [])])];
}

const catalog = {
  sourceUrl: 'https://www.orfoteknik.com/',
  products: [...products.values()].sort((a, b) => a.slug.localeCompare(b.slug)),
  categories: [...categories.values()].sort((a, b) => a.slug.localeCompare(b.slug)),
  staticPages: [...staticPages.values()],
};
fs.mkdirSync(path.dirname(outFile), { recursive: true });
fs.writeFileSync(outFile, JSON.stringify(catalog, null, 2) + '\n');
console.log(JSON.stringify({ sourceDir, outFile, products: catalog.products.length, categories: catalog.categories.length, staticPages: catalog.staticPages.length, withImages: catalog.products.filter((item) => item.images.length).length }, null, 2));
