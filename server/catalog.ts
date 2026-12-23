import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.join(dirname, 'data');
const pagesDir = path.join(dataDir, 'pages');

export type CatalogProduct = {
  slug: string;
  url: string;
  title: string;
  images: string[];
  lastmod?: string;
  price?: string;
  oldPrice?: string;
  brand?: string;
  discount?: string;
  categorySlug?: string;
};

export type CatalogCategory = {
  slug: string;
  url: string;
  title: string;
  lastmod?: string;
  productCount?: number;
};

export type Catalog = {
  sourceUrl: string;
  products: CatalogProduct[];
  categories: CatalogCategory[];
  staticPages: Array<{ url: string; lastmod?: string }>;
};

export type ImageMeta = {
  srcSet?: string;
  sizes?: string;
  width?: number;
  height?: number;
};

export type HomeProduct = CatalogProduct & {
  image?: string;
  imageSrcSet?: string;
  imageSizes?: string;
  imageWidth?: number;
  imageHeight?: number;
  href?: string;
  discount?: string;
};

export type NavDepartment = {
  title: string;
  slug: string;
  href: string;
  previewImage?: string;
  productCount?: number;
  featuredProduct?: {
    slug: string;
    title: string;
    brand?: string;
    price?: string;
    image?: string;
  };
  subcategories: Array<{ title: string; slug: string; href: string }>;
};

export type BrandItem = {
  slug: string;
  name: string;
  href: string;
  image?: string;
};

export type DepartmentSpotlight = {
  id: string;
  focal: string;
  aperture: string;
  label: string;
  slug: string;
  description: string;
  products: HomeProduct[];
};

export type StaticPageDetail = {
  slug: string;
  title: string;
  sourceUrl: string;
  blocks: Array<{ tag: string; text: string }>;
  scrapedAt: string;
};

export type HomeData = {
  name: string;
  tagline: string;
  sourceUrl: string;
  logo: string;
  hero: Array<{ image: string; href: string; slug: string; alt: string; label?: string; caption?: string } & ImageMeta>;
  featuredProducts: HomeProduct[];
  categories: CatalogCategory[];
  navigation?: NavDepartment[];
  brands?: BrandItem[];
  brandStory?: { title: string; paragraphs: string[] };
  departmentSpotlights?: DepartmentSpotlight[];
  banners: Array<{ image: string; href: string; slug: string; alt: string } & ImageMeta>;
  themeBanners: Array<{ image: string; href: string; slug: string; alt: string } & ImageMeta>;
  shipping: string;
  contact: {
    phoneDisplay: string;
    phoneHref: string;
    whatsappDisplay: string;
    whatsappHref: string;
    instagram: string;
    email?: string;
    address?: string;
  };
  productSections: Array<{ title: string; products: HomeProduct[] }>;
  newProductsTitle: string;
  limitedText: string;
  shoppingBanners: Array<{ title: string; subtitle: string; image: string } & ImageMeta>;
  footerMenus: Array<{ title: string; links: Array<{ title: string; href: string }>; text: string }>;
};

const readJson = <T>(file: string): T => JSON.parse(fs.readFileSync(file, 'utf8')) as T;

export const catalog = readJson<Catalog>(path.join(dataDir, 'catalog.json'));
export const home = readJson<HomeData>(path.join(dataDir, 'home.json'));
export const staticPagesMap: Record<string, StaticPageDetail> = fs.existsSync(path.join(dataDir, 'static-pages.json'))
  ? readJson<Record<string, StaticPageDetail>>(path.join(dataDir, 'static-pages.json'))
  : {};

export const productsDetailMap: Record<string, Record<string, unknown>> = fs.existsSync(path.join(dataDir, 'products-detail.json'))
  ? readJson<Record<string, Record<string, unknown>>>(path.join(dataDir, 'products-detail.json'))
  : {};

const safeName = (kind: string, slug: string, page = 1) => {
  const safeSlug = slug.replace(/[^a-zA-Z0-9._-]/g, '_');
  return `${kind}-${safeSlug}${page > 1 ? `-page-${page}` : ''}.json`;
};

export const cachePath = (kind: 'product' | 'category', slug: string, page = 1) =>
  path.join(pagesDir, safeName(kind, slug, page));

export const readCachedPage = <T>(kind: 'product' | 'category', slug: string, page = 1): T | null => {
  const file = cachePath(kind, slug, page);
  if (!fs.existsSync(file)) return null;
  try {
    return readJson<T>(file);
  } catch {
    return null;
  }
};

export const writeCachedPage = <T>(kind: 'product' | 'category', slug: string, page: number, value: T) => {
  fs.mkdirSync(pagesDir, { recursive: true });
  fs.writeFileSync(cachePath(kind, slug, page), JSON.stringify(value, null, 2) + '\n', 'utf8');
};

export const findProduct = (slug: string) => catalog.products.find((item) => item.slug === slug);
export const findCategory = (slug: string) => catalog.categories.find((item) => item.slug === slug);
export const findStaticPage = (slug: string): StaticPageDetail | null => staticPagesMap[slug] || null;
export const findProductDetail = <T>(slug: string): T | null => (productsDetailMap[slug] as T) || null;
export const saveProductDetail = <T extends Record<string, unknown>>(slug: string, value: T) => {
  productsDetailMap[slug] = value;
  try {
    fs.writeFileSync(path.join(dataDir, 'products-detail.json'), JSON.stringify(productsDetailMap), 'utf8');
  } catch {
    // Ignore read-only filesystem in serverless/readonly environments
  }
};

export const updateProductSummary = (slug: string, detail: { title?: string; price?: string; oldPrice?: string; brand?: string; images?: string[] }) => {
  const product = findProduct(slug);
  if (!product) return;
  product.title = detail.title || product.title;
  product.price = detail.price || product.price;
  product.oldPrice = detail.oldPrice || product.oldPrice;
  product.brand = detail.brand || product.brand;
  product.images = [...new Set([...(product.images || []), ...(detail.images || [])])];
  fs.writeFileSync(path.join(dataDir, 'catalog.json'), JSON.stringify(catalog, null, 2) + '\n', 'utf8');
};

export const updateCategorySummary = (slug: string, title: string) => {
  const category = findCategory(slug);
  if (!category) return;
  category.title = title || category.title;
  fs.writeFileSync(path.join(dataDir, 'catalog.json'), JSON.stringify(catalog, null, 2) + '\n', 'utf8');
};