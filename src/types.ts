export type Product = {
  slug: string;
  url: string;
  title: string;
  images?: string[];
  image?: string;
  imageSrcSet?: string;
  imageSizes?: string;
  imageWidth?: number;
  imageHeight?: number;
  href?: string;
  price?: string;
  oldPrice?: string;
  brand?: string;
  discount?: string;
  lastmod?: string;
  categorySlug?: string;
};

export type Category = {
  slug: string;
  url: string;
  title: string;
  href?: string;
  lastmod?: string;
  productCount?: number;
};

export type ImageMetadata = {
  srcSet?: string;
  sizes?: string;
  width?: number;
  height?: number;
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
  products: Product[];
};

export type HeroSlide = {
  image: string;
  href: string;
  slug: string;
  alt: string;
  label?: string;
  caption?: string;
} & ImageMetadata;

export type HomeData = {
  name: string;
  tagline: string;
  sourceUrl: string;
  logo: string;
  hero: HeroSlide[];
  featuredProducts: Product[];
  categories: Category[];
  navigation?: NavDepartment[];
  brands?: BrandItem[];
  brandStory?: { title: string; paragraphs: string[] };
  departmentSpotlights?: DepartmentSpotlight[];
  banners: Array<{ image: string; href: string; slug: string; alt: string } & ImageMetadata>;
  themeBanners: Array<{ image: string; href: string; slug: string; alt: string } & ImageMetadata>;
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
  productSections: Array<{ title: string; products: Product[] }>;
  newProductsTitle: string;
  limitedText: string;
  shoppingBanners: Array<{ title: string; subtitle: string; image: string } & ImageMetadata>;
  footerMenus: Array<{ title: string; links: Array<{ title: string; href: string }>; text: string }>;
};

export type Catalog = {
  sourceUrl: string;
  products: Product[];
  categories: Category[];
  staticPages: Array<{ url: string; lastmod?: string }>;
};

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
  products: Product[];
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

export type StaticPageDetail = {
  slug: string;
  title: string;
  sourceUrl: string;
  blocks: Array<{ tag: string; text: string }>;
  scrapedAt: string;
};

export type OrderListItem = {
  slug: string;
  title: string;
  brand?: string;
  price?: string;
  image?: string;
  sourceUrl: string;
  quantity: number;
};