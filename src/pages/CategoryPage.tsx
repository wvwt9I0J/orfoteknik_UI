import { useEffect, useMemo, useRef, useState } from 'react';
import { LayoutGrid, List } from 'lucide-react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { animate, stagger } from 'animejs';
import { getCategory } from '../api';
import { useData } from '../data';
import type { CategoryDetail } from '../types';
import { categoryPath, parseTryPrice, productPath, slugToReadableTitle } from '../utils';
import { PageState } from '../components/PageState';
import { ProductCard } from '../components/ProductCard';

type SortMode = 'default' | 'price-asc' | 'price-desc' | 'discount';
type ViewMode = 'grid' | 'list';

export function CategoryPage() {
  const { slug = '' } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const page = Math.max(1, Number.parseInt(searchParams.get('tp') || '1', 10) || 1);
  const { home, catalog } = useData();
  const [detail, setDetail] = useState<CategoryDetail | null>(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [selectedBrand, setSelectedBrand] = useState('');
  const [sortMode, setSortMode] = useState<SortMode>('default');
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const listRef = useRef<HTMLDivElement>(null);
  const summary = catalog?.categories.find((category) => category.slug === slug);

  useEffect(() => {
    let active = true;
    setDetail(null);
    setError('');
    setSelectedBrand('');
    setSortMode('default');
    getCategory(slug, page)
      .then((value) => { if (active) setDetail(value); })
      .catch((reason: unknown) => { if (active) setError(reason instanceof Error ? reason.message : 'Kategori alınamadı'); });
    return () => { active = false; };
  }, [slug, page, attempt]);

  const activeDepartment = useMemo(() => {
    const depts = home?.navigation || [];
    return depts.find(
      (dept) => dept.slug === slug || dept.subcategories.some((sub) => sub.slug === slug),
    );
  }, [home?.navigation, slug]);

  const availableBrands = useMemo(() => {
    if (!detail) return [];
    const set = new Set<string>();
    for (const p of detail.products) {
      if (p.brand) set.add(p.brand);
    }
    return [...set].sort((a, b) => a.localeCompare(b, 'tr'));
  }, [detail]);

  const displayedProducts = useMemo(() => {
    if (!detail) return [];
    let list = detail.products;
    if (selectedBrand) {
      list = list.filter((p) => p.brand === selectedBrand);
    }
    if (sortMode === 'price-asc') {
      list = [...list].sort((a, b) => parseTryPrice(a.price) - parseTryPrice(b.price));
    } else if (sortMode === 'price-desc') {
      list = [...list].sort((a, b) => parseTryPrice(b.price) - parseTryPrice(a.price));
    } else if (sortMode === 'discount') {
      list = [...list].sort((a, b) => Number(Boolean(b.discount)) - Number(Boolean(a.discount)));
    }
    return list;
  }, [detail, selectedBrand, sortMode]);

  useEffect(() => {
    if (!listRef.current || !detail) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const cards = listRef.current.querySelectorAll<HTMLElement>('.product-card, .product-list-row');
    if (!cards.length) return;
    const anim = animate(Array.from(cards).slice(0, 12), {
      id: 'Category cards enter',
      opacity: { from: 0, to: 1 },
      y: { from: 12, to: 0 },
      duration: 360,
      delay: stagger(28),
      ease: 'outExpo',
    });
    return () => {
      anim.pause();
    };
  }, [detail, viewMode, selectedBrand, sortMode]);

  if (error) {
    return <PageState title={summary?.title || slug} message={error} error onRetry={() => setAttempt((value) => value + 1)} />;
  }
  if (!detail) {
    return <PageState title={summary?.title || slug} message="Kategori verisi hazırlanıyor. Önbellekte olmayan sayfalar robots.txt crawl-delay kuralıyla çekilir." />;
  }

  const changePage = (nextPage: number) => setSearchParams({ tp: String(nextPage) });

  return (
    <div className="inner-shell">
      <div className="page-band">
        <div className="page-band-inner">
          <nav className="breadcrumbs-dark" aria-label="Sayfa yolu">
            <Link to="/">Anasayfa</Link>
            {activeDepartment && activeDepartment.slug !== slug && (
              <span>
                <span>/</span>
                <Link to={categoryPath(activeDepartment.slug)}>{activeDepartment.title}</Link>
              </span>
            )}
            <span>/</span>
            <span className="crumb-current">{detail.title}</span>
          </nav>
          <div className="page-band-head">
            <div>
              <h1>{detail.title}</h1>
              {detail.description && <p>{detail.description}</p>}
            </div>
            <div className="page-band-meta">
              <strong>{detail.totalProducts ?? detail.products.length}</strong>
              <span>ürün · Sayfa {detail.pagination.currentPage}/{detail.pagination.totalPages}</span>
            </div>
          </div>
        </div>
      </div>

      <section className="section inner-page category-page">
        {activeDepartment && activeDepartment.subcategories.length > 0 && (
          <nav className="subcat-strip" aria-label="Alt kategoriler">
            <Link
              to={categoryPath(activeDepartment.slug)}
              className={activeDepartment.slug === slug ? 'subcat-tab active' : 'subcat-tab'}
              data-af-target="control"
            >
              Tümü ({activeDepartment.title})
            </Link>
            {activeDepartment.subcategories.map((sub) => (
              <Link
                key={sub.slug}
                to={categoryPath(sub.slug)}
                className={sub.slug === slug ? 'subcat-tab active' : 'subcat-tab'}
                data-af-target="control"
              >
                {sub.title}
              </Link>
            ))}
          </nav>
        )}

        {detail.products.length > 0 && (
          <div className="catalog-toolbar">
            <div className="brand-filter-row" role="group" aria-label="Marka filtresi">
              {availableBrands.length > 1 && (
                <>
                  <button
                    type="button"
                    className={selectedBrand === '' ? 'filter-pill active' : 'filter-pill'}
                    onClick={() => setSelectedBrand('')}
                  >
                    Tüm markalar
                  </button>
                  {availableBrands.map((brand) => (
                    <button
                      key={brand}
                      type="button"
                      className={selectedBrand === brand ? 'filter-pill active' : 'filter-pill'}
                      onClick={() => setSelectedBrand(brand)}
                    >
                      {brand}
                    </button>
                  ))}
                </>
              )}
            </div>

            <div className="toolbar-right">
              <div className="view-toggle" role="group" aria-label="Görünüm modu">
                <button
                  type="button"
                  className={viewMode === 'grid' ? 'active' : ''}
                  onClick={() => setViewMode('grid')}
                  aria-label="Izgara görünümü"
                >
                  <LayoutGrid size={15} />
                </button>
                <button
                  type="button"
                  className={viewMode === 'list' ? 'active' : ''}
                  onClick={() => setViewMode('list')}
                  aria-label="Liste görünümü"
                >
                  <List size={15} />
                </button>
              </div>
              <label className="sort-control">
                <span>Sırala</span>
                <select value={sortMode} onChange={(e) => setSortMode(e.target.value as SortMode)}>
                  <option value="default">Önerilen</option>
                  <option value="price-asc">Fiyat: Artan</option>
                  <option value="price-desc">Fiyat: Azalan</option>
                  <option value="discount">İndirimli önce</option>
                </select>
              </label>
            </div>
          </div>
        )}

        {displayedProducts.length > 0 ? (
          <div ref={listRef} className={viewMode === 'grid' ? 'product-grid' : 'product-list-stack'}>
            {displayedProducts.map((product) =>
              viewMode === 'grid' ? (
                <ProductCard key={product.slug} product={product} />
              ) : (
                <Link key={product.slug} to={productPath(product.slug)} className="product-list-row" data-af-target="card">
                  <div className="product-list-thumb">
                    {(product.image || product.images?.[0]) && (
                      <img src={product.image || product.images?.[0]} alt={product.title} loading="lazy" />
                    )}
                  </div>
                  <div className="product-list-info">
                    <span className="product-brand">{product.brand || 'Orfo Katalog'}</span>
                    <h3>{product.title || slugToReadableTitle(product.slug)}</h3>
                  </div>
                  <div className="product-list-price">
                    {product.price ? <span className="price-new">{product.price}</span> : <span className="price-on-request">Detay</span>}
                    {product.oldPrice && product.oldPrice !== product.price && <span className="price-old">{product.oldPrice}</span>}
                  </div>
                </Link>
              ),
            )}
          </div>
        ) : (
          <p className="empty-message">Bu filtrede ürün bulunamadı.</p>
        )}

        <div className="inner-footer-bar">
          <div className="pagination">
            {detail.pagination.previousPage && (
              <button type="button" className="button" onClick={() => changePage(detail.pagination.previousPage!)} data-af-target="control">
                Önceki sayfa
              </button>
            )}
            {detail.pagination.nextPage && (
              <button type="button" className="button" onClick={() => changePage(detail.pagination.nextPage!)} data-af-target="control">
                Sonraki sayfa
              </button>
            )}
          </div>
          <a className="source-link" href={detail.sourceUrl} target="_blank" rel="noreferrer">
            Orijinal kategori sayfası
          </a>
        </div>
      </section>
    </div>
  );
}