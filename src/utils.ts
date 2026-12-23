export const productPath = (slug: string) => `/urun/${encodeURIComponent(slug)}`;
export const categoryPath = (slug: string) => `/kategori/${encodeURIComponent(slug)}`;

const STATIC_ROUTE_MAP: Record<string, string> = {
  '/': '/',
  '/arama': '/arama',
  '/markalar': '/markalar',
  '/iletisim': '/iletisim',
  '/sayfa/hakkimizda': '/hakkimizda',
  '/sayfa/kurumsal-satis': '/kurumsal-satis',
  '/sayfa/iletisim': '/iletisim',
  '/sayfa/mesafeli-satis-sozlesmesi': '/sayfa/mesafeli-satis-sozlesmesi',
  '/sayfa/gizlilik-ve-guvenlik': '/sayfa/gizlilik-ve-guvenlik',
  '/sayfa/iptal-ve-iade-sartlari': '/sayfa/iptal-ve-iade-sartlari',
  '/sayfa/kisisel-veriler-politikasi': '/sayfa/kisisel-veriler-politikasi',
};

export const resolveInternalPath = (href: string, slug = ''): string | null => {
  if (!href) return null;
  if (slug && href.includes('/urun/')) return productPath(slug);
  if (slug && href.includes('/kategori/')) return categoryPath(slug);
  try {
    const parsed = new URL(href, 'https://www.orfoteknik.com');
    if (parsed.hostname !== 'www.orfoteknik.com' && parsed.hostname !== 'orfoteknik.com') {
      return null;
    }
    const cleanPath = parsed.pathname.replace(/\/+$/, '') || '/';
    if (STATIC_ROUTE_MAP[cleanPath]) return STATIC_ROUTE_MAP[cleanPath];
    if (cleanPath.startsWith('/urun/')) {
      const part = cleanPath.slice('/urun/'.length);
      return part ? productPath(decodeURIComponent(part)) : null;
    }
    if (cleanPath.startsWith('/kategori/')) {
      const part = cleanPath.slice('/kategori/'.length);
      return part ? categoryPath(decodeURIComponent(part)) : null;
    }
    if (cleanPath.startsWith('/arama/')) {
      const q = decodeURIComponent(cleanPath.slice('/arama/'.length));
      return `/arama?q=${encodeURIComponent(q)}`;
    }
    return null;
  } catch {
    return null;
  }
};

export const internalHref = (href: string, slug = '') => resolveInternalPath(href, slug) || href;

export const isExternal = (href: string) => /^https?:\/\//.test(href);

export const parseTryPrice = (value?: string): number => {
  if (!value) return 0;
  const cleaned = value.replace(/[^\d.,]/g, '');
  if (!cleaned) return 0;
  const normalized = cleaned.includes(',')
    ? cleaned.replace(/\./g, '').replace(',', '.')
    : cleaned.replace(/\./g, '');
  const num = Number.parseFloat(normalized);
  return Number.isFinite(num) ? num : 0;
};

export const formatTryPrice = (value: number): string =>
  `${new Intl.NumberFormat('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value)} TL`;

export const slugToReadableTitle = (slug: string): string =>
  decodeURIComponent(slug)
    .replace(/-/g, ' ')
    .replace(/\b\w/g, (char) => char.toLocaleUpperCase('tr'));

export const buildWhatsappHref = (message: string, baseHref = 'https://wa.me/905426425304'): string => {
  const sep = baseHref.includes('?') ? '&' : '?';
  return `${baseHref}${sep}text=${encodeURIComponent(message)}`;
};