import type { Catalog, CategoryDetail, HomeData, ProductDetail, StaticPageDetail } from './types';

const request = async <T>(url: string): Promise<T> => {
  const response = await fetch(url);
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || `İstek başarısız: ${response.status}`);
  }
  return data as T;
};

export const getHome = () => request<HomeData>('/api/home');
export const getCatalog = () => request<Catalog>('/api/catalog');
export const getProduct = (slug: string) => request<ProductDetail>(`/api/products/${encodeURIComponent(slug)}`);
export const getCategory = (slug: string, page = 1) =>
  request<CategoryDetail>(`/api/categories/${encodeURIComponent(slug)}?tp=${page}`);
export const getStaticPage = (slug: string) =>
  request<StaticPageDetail>(`/api/pages/${encodeURIComponent(slug)}`);