import { useMemo, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useData } from '../data';

export function BrandsPage() {
  const { home, catalog } = useData();
  const [filter, setFilter] = useState('');

  const brandCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of catalog?.products || []) {
      if (p.brand) {
        const key = p.brand.trim().toLocaleLowerCase('tr');
        counts.set(key, (counts.get(key) || 0) + 1);
      }
    }
    return counts;
  }, [catalog]);

  const brands = useMemo(() => {
    const all = home?.brands || [];
    const needle = filter.trim().toLocaleLowerCase('tr');
    if (!needle) return all;
    return all.filter((b) => b.name.toLocaleLowerCase('tr').includes(needle));
  }, [home?.brands, filter]);

  return (
    <div className="inner-shell">
      <div className="page-band">
        <div className="page-band-inner">
          <nav className="breadcrumbs-dark" aria-label="Sayfa yolu">
            <Link to="/">Anasayfa</Link>
            <span>/</span>
            <span className="crumb-current">Markalar</span>
          </nav>
          <div className="page-band-head">
            <div>
              <h1>Yetkili ve katalog markaları</h1>
              <p>Fotoğraf makineleri, objektifler, drone, gimbal, stüdyo ışığı ve aksesuar markaları.</p>
            </div>
            <div className="page-band-meta">
              <strong>{brands.length}</strong>
              <span>marka</span>
            </div>
          </div>
        </div>
      </div>

      <section className="section inner-page brands-page">
        <div className="brands-filter-bar">
          <input
            type="search"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Marka ara (ör. Canon, Nikon, Fujifilm, DJI)"
            aria-label="Marka ara"
          />
        </div>

        <div className="brands-directory-grid">
          {brands.map((brand) => {
            const count = brandCounts.get(brand.name.trim().toLocaleLowerCase('tr')) || 0;
            return (
              <Link
                key={brand.slug}
                to={`/arama?brand=${encodeURIComponent(brand.name)}`}
                className="brand-directory-card"
                data-af-target="card"
              >
                <div className="brand-directory-top">
                  <strong>{brand.name}</strong>
                  <ArrowUpRight size={15} strokeWidth={1.6} />
                </div>
                <span className="brand-directory-meta">
                  {count > 0 ? `${count} kayıtlı ürün` : 'Katalogda ara'}
                </span>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}