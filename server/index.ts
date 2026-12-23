import compression from 'compression';
import express, { type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { catalog, findStaticPage, home, productsDetailMap } from './catalog';
import { getCategoryPage, getProductPage } from './scraper';

const app = express();
const port = Number(process.env.PORT || 3001);
const dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(dirname, '..');

app.disable('x-powered-by');
app.use(compression());

const slimCatalogProduct = <T extends { images?: string[]; image?: string }>(product: T) => ({
  ...product,
  image: product.image || product.images?.[0],
  images: undefined,
});

const slimHomeProduct = <T extends { images?: string[]; image?: string }>(product: T) => ({
  ...product,
  image: product.image || product.images?.[0],
  images: product.images?.slice(0, 2),
});

const homePayload = () => ({
  ...home,
  featuredProducts: (home.featuredProducts || []).map(slimHomeProduct),
  productSections: (home.productSections || []).map((section) => ({
    ...section,
    products: section.products.map(slimHomeProduct),
  })),
  departmentSpotlights: (home.departmentSpotlights || []).map((spot) => ({
    ...spot,
    products: (spot.products || []).map(slimHomeProduct),
  })),
});

const catalogPayload = () => ({
  ...catalog,
  products: catalog.products.map(slimCatalogProduct),
});

app.get('/api/health', (_request, response) => {
  response.json({
    ok: true,
    products: catalog.products.length,
    categories: catalog.categories.length,
    cachedDetails: Object.keys(productsDetailMap).length,
    crawlDelayMs: 500,
  });
});

app.get('/api/home', (_request, response) => {
  response.set('Cache-Control', 'public, max-age=300');
  response.json(homePayload());
});

app.get('/api/catalog', (_request, response) => {
  response.set('Cache-Control', 'public, max-age=300');
  response.json(catalogPayload());
});

app.get('/api/pages/:slug', (request, response) => {
  const detail = findStaticPage(request.params.slug);
  if (!detail) {
    response.status(404).json({ error: 'Sayfa bulunamadı' });
    return;
  }
  response.set('Cache-Control', 'public, max-age=3600');
  response.json(detail);
});

app.get('/api/products/:slug', async (request, response) => {
  try {
    const detail = await getProductPage(request.params.slug);
    response.json(detail);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Ürün sayfası alınamadı';
    response.status(message.includes('katalogda') ? 404 : 502).json({ error: message });
  }
});

app.get('/api/categories/:slug', async (request, response) => {
  try {
    const page = Math.max(1, Number.parseInt(String(request.query.tp || request.query.page || '1'), 10) || 1);
    const detail = await getCategoryPage(request.params.slug, page);
    response.json(detail);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Kategori sayfası alınamadı';
    response.status(message.includes('katalogda') ? 404 : 502).json({ error: message });
  }
});

if (process.env.NODE_ENV === 'production') {
  const distDir = path.join(rootDir, 'dist');
  const indexPath = path.join(distDir, 'index.html');
  const sendAppHtml = (_request: Request, response: Response) => {
    try {
      const template = fs.readFileSync(indexPath, 'utf8');
      const initialData = JSON.stringify({ home: homePayload(), catalog: catalogPayload() })
        .replace(/</g, '\\u003c')
        .replace(/\u2028/g, '\\u2028')
        .replace(/\u2029/g, '\\u2029');
      const html = template.replace(
        '<div id="root"></div>',
        `<script>window.__ORFO_INITIAL_DATA__=${initialData};</script><div id="root"></div>`,
      );
      response.set('Cache-Control', 'no-cache');
      response.type('html').send(html);
    } catch (error) {
      console.error('Üretim HTML hazırlanamadı:', error);
      response.status(503).send('Üretim derlemesi bulunamadı. Önce npm run build çalıştırın.');
    }
  };

  app.get('/index.html', sendAppHtml);
  app.use(express.static(distDir, {
    index: false,
    setHeaders: (response, filePath) => {
      if (filePath.endsWith('index.html')) {
        response.setHeader('Cache-Control', 'no-cache');
      } else if (filePath.includes(`${path.sep}assets${path.sep}`)) {
        response.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      } else {
        response.setHeader('Cache-Control', 'public, max-age=3600');
      }
    },
  }));
  app.get('*', sendAppHtml);
}

app.listen(port, '0.0.0.0', () => {
  console.log(`Orfo Teknik API: http://0.0.0.0:${port}`);
  console.log(`Katalog: ${catalog.products.length} ürün, ${catalog.categories.length} kategori`);
});