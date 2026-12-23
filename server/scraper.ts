import { parse, type HTMLElement } from 'node-html-parser';
import {
  catalog,
  findCategory,
  findProduct,
  findProductDetail,
  home,
  readCachedPage,
  saveProductDetail,
  updateCategorySummary,
  updateProductSummary,
  writeCachedPage,
} from './catalog.js';

const ORIGIN = 'https://www.orfoteknik.com';
const USER_AGENT = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const CRAWL_DELAY_MS = 500;

export type ProductDetail = {
  kind: 'product';
  slug: string;
  title: string;
  price: string;
  oldPrice: string;
  brand: string;
  description: string[];
  specifications: Array<{ title: string; content: string }>;
  categories: Array<{ slug: string; title: string; url: string }>;
  images: string[];
  shipping: string;
  sourceUrl: string;
  scrapedAt: string;
};

export type CategoryDetail = {
  kind: 'category';
  slug: string;
  page: number;
  title: string;
  description: string;
  products: Array<Record<string, unknown>>;
  totalProducts: number | null;
  pagination: {
    currentPage: number;
    totalPages: number;
    nextPage: number | null;
    previousPage: number | null;
  };
  sourceUrl: string;
  scrapedAt: string;
};

let lastRequestAt = 0;
let requestQueue: Promise<unknown> = Promise.resolve();
const inFlight = new Map<string, Promise<unknown>>();

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const absoluteUrl = (value: string) => {
  if (!value) return '';
  if (value.startsWith('//')) return `https:${value}`;
  return new URL(value, ORIGIN).toString();
};

const cleanText = (value: string) => value.replace(/\s+/g, ' ').trim();
const elementText = (element: HTMLElement | null) => cleanText(element?.text || '');
const attr = (element: HTMLElement | null, name: string) => element?.getAttribute(name) || '';

const slugFromUrl = (value: string, kind: 'urun' | 'kategori') => {
  try {
    const parts = new URL(absoluteUrl(value)).pathname.split('/').filter(Boolean);
    const index = parts.lastIndexOf(kind);
    return index >= 0 ? parts[index + 1] || '' : '';
  } catch {
    return '';
  }
};

const assertAllowed = (url: URL) => {
  const pathname = url.pathname;
  const allowed = pathname.startsWith('/urun/') || pathname.startsWith('/kategori/');
  const disallowed = [
    '/uye-girisi', '/uye-ol', '/sifremi-unuttum', '/sepet', '/hesabim', '/dosya/',
    '/admin/', '/brand/listByCategory', '/cart/', '/panel/', '/order/', '/odeme',
    '/iletisim-formu', '/havale-bildirim', '/iade-ve-iptal-formu', '/kargo-takibi',
    '/siparis-sorgula', '/siparislerim',
  ];
  if (!allowed || disallowed.some((item) => pathname.startsWith(item))) {
    throw new Error(`robots.txt nedeniyle istek engellendi: ${url.pathname}`);
  }
};

const politeFetch = (url: string) => {
  const run = async () => {
    const target = new URL(url);
    assertAllowed(target);
    const wait = Math.max(0, CRAWL_DELAY_MS - (Date.now() - lastRequestAt));
    if (wait > 0) await sleep(wait);
    lastRequestAt = Date.now();
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12_000);
    try {
      const response = await fetch(target, {
        headers: {
          'User-Agent': USER_AGENT,
          Accept: 'text/html,application/xhtml+xml',
        },
        signal: controller.signal,
      });
      if (!response.ok) throw new Error(`Kaynak sayfa HTTP ${response.status}: ${target.pathname}`);
      return response.text();
    } finally {
      clearTimeout(timeout);
    }
  };
  const result = requestQueue.then(run, run);
  requestQueue = result.then(() => undefined, () => undefined);
  return result;
};

const parseShowcase = (element: HTMLElement) => {
  const primaryLink = element.querySelector('.showcase-image a[href*="/urun/"]');
  const link = primaryLink || element.querySelector('a[href*="/urun/"]');
  const href = attr(link, 'href');
  const image = element.querySelector('.showcase-image img');
  const priceNew = elementText(element.querySelector('.showcase-price-new'));
  const price = priceNew || elementText(element.querySelector('.showcase-price'));
  const imgSrc = attr(image, 'data-src') || attr(image, 'src');
  return {
    slug: slugFromUrl(href, 'urun'),
    title: elementText(element.querySelector('.showcase-title')) || attr(image, 'alt') || elementText(link),
    brand: elementText(element.querySelector('.showcase-brand')),
    price,
    oldPrice: elementText(element.querySelector('.showcase-price-old')),
    discount: elementText(element.querySelector('.discount-label')),
    image: absoluteUrl(imgSrc),
    images: element.querySelectorAll('.showcase-image img').map((img) => absoluteUrl(attr(img, 'data-src') || attr(img, 'src'))).filter(Boolean),
    href,
    url: absoluteUrl(href),
  };
};

export const parseProduct = (slug: string, html: string): ProductDetail => {
  const root = parse(html);
  const title = elementText(root.querySelector('.product-title')) || elementText(root.querySelector('h1')) || elementText(root.querySelector('title'));
  const pItems = root.querySelectorAll('.product-detail p, .product-detail h2, .product-detail h3, .product-detail h4').map((el) => cleanText(el.text)).filter((t) => t.length > 2);
  const descriptionItems = root.querySelectorAll('.detail-desc-list li, .product-detail li').map((element) => cleanText(element.text)).filter((t) => t.length > 2);
  const descriptionText = elementText(root.querySelector('.product-detail')) || elementText(root.querySelector('.detail-desc-list'));
  const description = pItems.length >= 2
    ? [...new Set(pItems)]
    : descriptionItems.length >= 2
      ? [...new Set(descriptionItems)]
      : descriptionText
        ? [descriptionText]
        : [];
  const imageElements = [
    ...root.querySelectorAll('.product-image img, .product-thumb-image img, .product-gallery img'),
    ...root.querySelectorAll('[data-zoom-image], [data-image]'),
  ];
  const images = imageElements
    .map((element) => absoluteUrl(attr(element, 'data-zoom-image') || attr(element, 'data-image') || attr(element, 'data-src') || attr(element, 'src')))
    .filter((u) => u && !u.includes('loading') && !u.startsWith('data:'));
  const specifications = root.querySelectorAll('.product-list-row')
    .filter((row) => !(row.getAttribute('class') || '').split(/\s+/).includes('product-categories'))
    .map((row) => ({
      title: elementText(row.querySelector('.product-list-title')),
      content: elementText(row.querySelector('.product-list-content')),
    }))
    .filter((item) => item.title && item.content);
  const categories = root.querySelectorAll('.product-categories a').map((element) => {
    const href = attr(element, 'href');
    return { slug: slugFromUrl(href, 'kategori'), title: elementText(element), url: absoluteUrl(href) };
  }).filter((item) => item.slug);
  const price = elementText(root.querySelector('.product-price-new')) || elementText(root.querySelector('.product-price'));
  const rawOldPrice = elementText(root.querySelector('.product-price-old'));
  return {
    kind: 'product',
    slug,
    title,
    price,
    oldPrice: rawOldPrice && rawOldPrice !== price ? rawOldPrice : '',
    brand: elementText(root.querySelector('.product-brand')),
    description,
    specifications,
    categories,
    images: [...new Set(images)],
    shipping: elementText(root.querySelector('.product-kargoyazisi')) || home.shipping,
    sourceUrl: `${ORIGIN}/urun/${slug}`,
    scrapedAt: new Date().toISOString(),
  };
};

export const parseCategory = (slug: string, page: number, html: string): CategoryDetail => {
  const root = parse(html);
  const rawTitle = elementText(root.querySelector('title')) || elementText(root.querySelector('.category-title')) || slug;
  const title = rawTitle.replace(/^\d+\.\s*Sayfa\s*-\s*/i, '').replace(/\s*\|\s*Orfo Teknik.*$/i, '') || slug;
  const description = elementText(root.querySelector('.category-description')) || attr(root.querySelector('meta[name="description"]'), 'content');
  const products = root.querySelectorAll('.showcase').map(parseShowcase).filter((item) => item.slug);
  const recordText = elementText(root.querySelector('.record-count'));
  const totalMatch = recordText.match(/Toplam\s+(\d+)/i);
  const totalProducts = totalMatch ? Number(totalMatch[1]) : null;
  const paginationLinks = root.querySelectorAll('.paginate-content a[href*="tp="], .paginate-right a[href*="tp="], .paginate-left a[href*="tp="]');
  const pageNumbers = paginationLinks.map((link) => {
    try {
      return Number(new URL(attr(link, 'href'), ORIGIN).searchParams.get('tp')) || 0;
    } catch {
      return 0;
    }
  }).filter(Boolean);
  const nextHref = attr(root.querySelector('.paginate-right a[href*="tp="]'), 'href');
  const previousHref = attr(root.querySelector('.paginate-left a[href*="tp="]'), 'href');
  const pageFromHref = (href: string) => {
    if (!href) return null;
    try {
      return Number(new URL(href, ORIGIN).searchParams.get('tp')) || null;
    } catch {
      return null;
    }
  };
  const totalPages = Math.max(page, ...pageNumbers, totalProducts ? Math.ceil(totalProducts / 30) : 0);
  return {
    kind: 'category',
    slug,
    page,
    title,
    description,
    products,
    totalProducts,
    pagination: {
      currentPage: page,
      totalPages,
      nextPage: pageFromHref(nextHref),
      previousPage: pageFromHref(previousHref) ?? (page > 1 ? page - 1 : null),
    },
    sourceUrl: `${ORIGIN}/kategori/${slug}${page > 1 ? `?tp=${page}` : ''}`,
    scrapedAt: new Date().toISOString(),
  };
};

const withCatalogImages = (slug: string, images: string[]) => [
  ...new Set([...images, ...(findProduct(slug)?.images || [])]),
].filter(Boolean);

const fallbackProductFromCatalog = (slug: string): ProductDetail => {
  const item = findProduct(slug);
  const cat = item?.categorySlug ? findCategory(item.categorySlug) : undefined;
  return {
    kind: 'product',
    slug,
    title: item?.title || slug.replace(/-/g, ' '),
    price: item?.price || '',
    oldPrice: item?.oldPrice && item.oldPrice !== item.price ? item.oldPrice : '',
    brand: item?.brand || '',
    description: [],
    specifications: [],
    categories: cat ? [{ slug: cat.slug, title: cat.title || cat.slug, url: cat.url }] : [],
    images: item?.images || [],
    shipping: home.shipping,
    sourceUrl: `${ORIGIN}/urun/${slug}`,
    scrapedAt: new Date().toISOString(),
  };
};

export const getProductPage = async (slug: string): Promise<ProductDetail> => {
  const indexed = findProductDetail<ProductDetail>(slug);
  if (indexed) return { ...indexed, images: withCatalogImages(slug, indexed.images || []) };
  const cached = readCachedPage<ProductDetail>('product', slug);
  if (cached) return { ...cached, images: withCatalogImages(slug, cached.images || []) };

  const inCatalog = findProduct(slug);
  if (!inCatalog) throw new Error('Ürün katalogda bulunamadı');

  const key = `product:${slug}`;
  if (inFlight.has(key)) return inFlight.get(key) as Promise<ProductDetail>;
  const promise = (async () => {
    try {
      const html = await politeFetch(`${ORIGIN}/urun/${slug}`);
      const detail = parseProduct(slug, html);
      detail.images = withCatalogImages(slug, detail.images);
      saveProductDetail(slug, detail);
      updateProductSummary(slug, detail);
      return detail;
    } catch {
      // Never block or 502 if upstream is temporarily unreachable — serve verified catalog record
      return fallbackProductFromCatalog(slug);
    }
  })();
  inFlight.set(key, promise);
  try {
    return await promise;
  } finally {
    inFlight.delete(key);
  }
};

export const getCategoryPage = async (slug: string, page = 1): Promise<CategoryDetail> => {
  const cached = readCachedPage<CategoryDetail>('category', slug, page);
  if (cached) return cached;
  const cat = findCategory(slug);
  if (!cat) throw new Error('Kategori katalogda bulunamadı');

  const key = `category:${slug}:${page}`;
  if (inFlight.has(key)) return inFlight.get(key) as Promise<CategoryDetail>;
  const promise = (async () => {
    try {
      const html = await politeFetch(`${ORIGIN}/kategori/${slug}${page > 1 ? `?tp=${page}` : ''}`);
      const detail = parseCategory(slug, page, html);
      writeCachedPage('category', slug, page, detail);
      updateCategorySummary(slug, detail.title);
      return detail;
    } catch {
      const localMatches = catalog.products.filter((p) => p.categorySlug === slug);
      return {
        kind: 'category' as const,
        slug,
        page,
        title: cat.title || slug,
        description: '',
        products: localMatches,
        totalProducts: localMatches.length,
        pagination: { currentPage: 1, totalPages: 1, nextPage: null, previousPage: null },
        sourceUrl: `${ORIGIN}/kategori/${slug}`,
        scrapedAt: new Date().toISOString(),
      };
    }
  })();
  inFlight.set(key, promise);
  try {
    return await promise;
  } finally {
    inFlight.delete(key);
  }
};