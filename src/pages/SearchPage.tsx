import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useData } from '../data';
import { parseTryPrice } from '../utils';
import { ProductCard } from '../components/ProductCard';

type SortMode = 'relevance' | 'price-asc' | 'price-desc' | 'discount';

export function SearchPage() {
  const { catalog } = useData();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQuery = searchParams.get('q') || '';
  const initialBrand = searchParams.get('brand') || '';
  const [query, setQuery] = useState(initialQuery);
  const [brand, setBrand] = useState(initialBrand);
  const [onlyPriced, setOnlyPriced] = useState(true);
  const [sortMode, setSortMode] = useState<SortMode>('relevance');
  const [visibleCount, setVisibleCount] = useState(24);

  const allBrands = useMemo(() => {
    const set = new Set<string>();
    for (const p of catalog?.products || []) {
      if (p.brand) set.add(p.brand);
    }
    return [...set].sort((a, b) => a.localeCompare(b, 'tr'));
  }, [catalog]);

  const filtered = useMemo(() => {
    if (!catalog) return [];
    const q = query.trim().toLocaleLowerCase('tr');
    const b = brand.trim().toLocaleLowerCase('tr');
    let list = catalog.products.filter((product) => {
      if (onlyPriced && !product.price && !q && !b) return false;
      if (b && (product.brand || '').toLocaleLowerCase('tr') !== b && !product.slug.toLocaleLowerCase('tr').includes(b)) {
        return false;
      }
      if (q) {
        const hay = `${product.title} ${product.brand || ''} ${product.slug}`.toLocaleLowerCase('tr');
        return hay.includes(q);
      }
      return true;
    });

    if (sortMode === 'price-asc') {
      list = [...list].sort((a, bItem) => (parseTryPrice(a.price) || 9e9) - (parseTryPrice(bItem.price) || 9e9));
    } else if (sortMode === 'price-desc') {
      list = [...list].sort((a, bItem) => parseTryPrice(bItem.price) - parseTryPrice(a.price));
    } else if (sortMode === 'discount') {
      list = [...list].sort((a, bItem) => Number(Boolean(bItem.discount)) - Number(Boolean(a.discount)));
    } else {
      list = [...list].sort((a, bItem) => Number(Boolean(bItem.price)) - Number(Boolean(a.price)));
    }
    return list;
  }, [catalog, query, brand, onlyPriced, sortMode]);

  const applyParams = (nextQ: string, nextB: string) => {
    const params: Record<string, string> = {};
    if (nextQ.trim()) params.q = nextQ.trim();
    if (nextB.trim()) params.brand = nextB.trim();
    setSearchParams(params);
    setVisibleCount(24);
  };

  return (
    <div className="inner-shell">
      <div className="page-band">
        <div className="page-band-inner">
          <nav className="breadcrumbs-dark" aria-label="Sayfa yolu">
            <Link to="/">Anasayfa</Link>
            <span>/</span>
            <span className="crumb-current">Katalog arama</span>
          </nav>
          <div className="page-band-head">
            <div>
              <h1>{brand ? `${brand} ürünleri` : query ? `“${query}” sonuçları` : 'Katalog arama'}</h1>
              <p>Orfo Teknik ürün envanterinde model, marka veya ekipman türüne göre filtreleyin.</p>
            </div>
            <div className="page-band-meta">
              <strong>{filtered.length}</strong>
              <span>ürün bulundu</span>
            </div>
          </div>
        </div>
      </div>

      <section className="section inner-page search-page">
        <div className="search-controls-bar">
          <input
            type="search"
            value={query}
            onChange={(e) => { setQuery(e.target.value); applyParams(e.target.value, brand); }}
            placeholder="Model, odak uzunluğu veya ürün adı ara"
            aria-label="Katalogda ara"
            className="search-page-input"
          />
          <select value={brand} onChange={(e) => { setBrand(e.target.value); applyParams(query, e.target.value); }} aria-label="Marka seç">
            <option value="">Tüm markalar</option>
            {allBrands.map((item) => (
              <option key={item} value={item}>{item}</option>
            ))}
          </select>
          <select value={sortMode} onChange={(e) => setSortMode(e.target.value as SortMode)} aria-label="Sıralama">
            <option value="relevance">Önerilen</option>
            <option value="price-asc">Fiyat: Artan</option>
            <option value="price-desc">Fiyat: Azalan</option>
            <option value="discount">İndirimli önce</option>
          </select>
          <label className="checkbox-toggle">
            <input type="checkbox" checked={onlyPriced} onChange={(e) => setOnlyPriced(e.target.checked)} />
            <span>Fiyatlı stoklar önce</span>
          </label>
        </div>

        {filtered.length > 0 ? (
          <>
            <div className="product-grid">
              {filtered.slice(0, visibleCount).map((product) => (
                <ProductCard key={product.slug} product={product} />
              ))}
            </div>
            {filtered.length > visibleCount && (
              <div className="section-footer-row">
                <button
                  type="button"
                  className="button"
                  onClick={() => setVisibleCount((c) => c + 24)}
                  data-af-target="control"
                >
                  Daha fazla göster ({filtered.length - visibleCount} ürün kaldı)
                </button>
              </div>
            )}
          </>
        ) : (
          <p className="empty-message">Aramanızla eşleşen ürün bulunamadı. Farklı bir anahtar kelime veya marka deneyin.</p>
        )}
      </section>
    </div>
  );
}