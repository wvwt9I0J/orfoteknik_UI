import { metric } from '@vercel/functions';
import { catalog, catalogPayload, findStaticPage, homePayload, productsDetailMap } from '../server/catalog.js';
import { getCategoryPage, getProductPage } from '../server/scraper.js';

const CACHE_LONG = 'public, max-age=300, s-maxage=3600, stale-while-revalidate=86400';

const json = (body: unknown, status = 200, cacheControl = CACHE_LONG) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': cacheControl,
    },
  });

const resolveSegments = (url: URL) => {
  const routeParams = url.searchParams.getAll('route').filter(Boolean);
  const rawPath = routeParams.length > 0 ? routeParams.join('/') : url.pathname.replace(/^\/api\/?/, '');
  let decoded = rawPath;
  try {
    decoded = decodeURIComponent(rawPath);
  } catch {
    decoded = rawPath;
  }
  return decoded.replace(/^\/+|\/+$/g, '').split('/').filter(Boolean);
};

export async function GET(request: Request): Promise<Response> {
  const startedAt = performance.now();
  const url = new URL(request.url);
  const segments = resolveSegments(url);
  const resource = segments[0] || '';

  if (segments.length === 1 && resource === 'health') {
    return json(
      {
        ok: true,
        products: catalog.products.length,
        categories: catalog.categories.length,
        cachedDetails: Object.keys(productsDetailMap).length,
        crawlDelayMs: 500,
      },
      200,
      'no-store',
    );
  }

  let routeTag = 'not_found';
  let outcome = 'success';

  try {
    if (segments.length === 1 && resource === 'home') {
      routeTag = 'home';
      return json(homePayload());
    }

    if (segments.length === 1 && resource === 'catalog') {
      routeTag = 'catalog';
      return json(catalogPayload());
    }

    if (segments.length === 2 && resource === 'pages') {
      routeTag = 'pages';
      const detail = findStaticPage(segments[1]);
      if (!detail) {
        outcome = 'not_found';
        return json({ error: 'Sayfa bulunamadı' }, 404, 'no-store');
      }
      return json(detail);
    }

    if (segments.length === 2 && resource === 'products') {
      routeTag = 'products';
      try {
        const detail = await getProductPage(segments[1]);
        return json(detail);
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Ürün sayfası alınamadı';
        const status = message.includes('katalogda') ? 404 : 502;
        outcome = status === 404 ? 'not_found' : 'error';
        if (status >= 500) console.error('API product error:', segments[1], error);
        return json({ error: message }, status, 'no-store');
      }
    }

    if (segments.length === 2 && resource === 'categories') {
      routeTag = 'categories';
      try {
        const page = Math.max(
          1,
          Number.parseInt(url.searchParams.get('tp') || url.searchParams.get('page') || '1', 10) || 1,
        );
        const detail = await getCategoryPage(segments[1], page);
        return json(detail);
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Kategori sayfası alınamadı';
        const status = message.includes('katalogda') ? 404 : 502;
        outcome = status === 404 ? 'not_found' : 'error';
        if (status >= 500) console.error('API category error:', segments[1], error);
        return json({ error: message }, status, 'no-store');
      }
    }

    outcome = 'not_found';
    return json({ error: 'Endpoint bulunamadı' }, 404, 'no-store');
  } catch (error) {
    outcome = 'error';
    console.error('API unexpected error:', url.pathname, error);
    return json({ error: 'Sunucu hatası' }, 500, 'no-store');
  } finally {
    metric('api.request', 1, { route: routeTag, outcome });
    metric('api.duration_ms', performance.now() - startedAt, { route: routeTag, outcome });
  }
}