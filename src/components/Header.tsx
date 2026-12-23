import { useMemo, useRef, useState, type FormEvent } from 'react';
import { ArrowRight, Menu, Minus, Phone, Plus, Search, ShoppingBag, Trash2, X } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useData } from '../data';
import { useOrderList } from '../orderList';
import { buildWhatsappHref, categoryPath, formatTryPrice, productPath, slugToReadableTitle } from '../utils';
import { Logo } from './Logo';

export function Header() {
  const { home, catalog } = useData();
  const { items, count, subtotal, drawerOpen, setDrawerOpen, updateQuantity, removeItem, clearList } = useOrderList();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [activeDeptSlug, setActiveDeptSlug] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const closeTimerRef = useRef<number | null>(null);

  const results = useMemo(() => {
    if (!catalog || query.trim().length < 2) return [];
    const needle = query.trim().toLocaleLowerCase('tr');
    return catalog.products
      .filter((product) =>
        `${product.title} ${product.brand || ''} ${product.slug}`.toLocaleLowerCase('tr').includes(needle),
      )
      .sort((a, b) => Number(Boolean(b.price)) - Number(Boolean(a.price)))
      .slice(0, 6);
  }, [catalog, query]);

  const departments = home?.navigation || [];
  const activeDept = departments.find((d) => d.slug === activeDeptSlug) || null;

  if (!home || !catalog) return null;

  const openMega = (slug: string) => {
    if (closeTimerRef.current) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    setActiveDeptSlug(slug);
  };

  const scheduleCloseMega = () => {
    if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current);
    closeTimerRef.current = window.setTimeout(() => setActiveDeptSlug(null), 160);
  };

  const cancelCloseMega = () => {
    if (closeTimerRef.current) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  const submitSearch = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;
    const exact = catalog.products.find((product) => product.slug === trimmed);
    if (exact) {
      navigate(productPath(exact.slug));
    } else {
      navigate(`/arama?q=${encodeURIComponent(trimmed)}`);
    }
    setQuery('');
    setSearchFocused(false);
  };

  const whatsappSummary = () => {
    const lines = [
      'Merhaba Orfo Teknik, aşağıdaki ürünler için sipariş / stok bilgisi almak istiyorum:',
      ...items.map((item) => `- ${item.title} (${item.quantity} adet${item.price ? ` · ${item.price}` : ''})`),
    ];
    if (subtotal > 0) lines.push(`Tahmini Toplam: ${formatTryPrice(subtotal)}`);
    return buildWhatsappHref(lines.join('\n'), home.contact.whatsappHref);
  };

  return (
    <header className="site-header" onMouseLeave={scheduleCloseMega}>
      <div className="topbar">
        <div className="topbar-inner">
          <span className="topbar-shipping">{home.shipping}</span>
          <div className="topbar-right">
            <div className="topbar-links">
              <Link to="/markalar">Markalar</Link>
              <Link to="/hakkimizda">Hakkımızda</Link>
              <Link to="/kurumsal-satis">Kurumsal Satış</Link>
              <Link to="/iletisim">İletişim</Link>
            </div>
            <div className="topbar-contact">
              <a href={home.contact.phoneHref}>{home.contact.phoneDisplay}</a>
              <a href={home.contact.whatsappHref} target="_blank" rel="noreferrer">
                WhatsApp {home.contact.whatsappDisplay}
              </a>
            </div>
          </div>
        </div>
      </div>

      <div className="header-main">
        <Link to="/" className="logo-link" aria-label={home.name} data-af-target="control">
          <Logo home={home} />
        </Link>

        <form className="search-form search-form-wide" onSubmit={submitSearch} role="search">
          <Search size={16} strokeWidth={1.6} aria-hidden="true" />
          <input
            value={query}
            onFocus={() => setSearchFocused(true)}
            onBlur={() => window.setTimeout(() => setSearchFocused(false), 180)}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Hangi ürünü veya markayı aramıştınız?"
            aria-label="Ürün ara"
          />
          {query && (
            <button type="button" onClick={() => setQuery('')} aria-label="Aramayı temizle">
              <X size={15} strokeWidth={1.6} />
            </button>
          )}
          {searchFocused && query.trim().length >= 2 && (
            <div className="search-results">
              {results.map((product) => (
                <Link
                  key={product.slug}
                  to={productPath(product.slug)}
                  onClick={() => { setQuery(''); setSearchFocused(false); }}
                >
                  <div className="search-result-main">
                    {product.brand && <span className="search-result-brand">{product.brand}</span>}
                    <span className="search-result-title">{product.title || slugToReadableTitle(product.slug)}</span>
                  </div>
                  {product.price && <small>{product.price}</small>}
                </Link>
              ))}
              {results.length > 0 ? (
                <Link
                  to={`/arama?q=${encodeURIComponent(query.trim())}`}
                  className="search-see-all"
                  onClick={() => { setQuery(''); setSearchFocused(false); }}
                >
                  <span>“{query.trim()}” için tüm sonuçları gör</span>
                  <ArrowRight size={14} />
                </Link>
              ) : (
                <span className="search-empty">Sonuç bulunamadı</span>
              )}
            </div>
          )}
        </form>

        <div className="header-actions">
          <button
            type="button"
            className="order-list-trigger"
            onClick={() => setDrawerOpen(true)}
            aria-label={`Sipariş listesi (${count} ürün)`}
            data-af-target="control"
          >
            <ShoppingBag size={18} strokeWidth={1.6} />
            <span className="order-label">Liste</span>
            <span className="order-list-count">{count}</span>
          </button>

          <a className="icon-link desktop-contact" href={home.contact.phoneHref} aria-label="Telefon" data-af-target="control">
            <Phone size={18} strokeWidth={1.6} />
          </a>

          <button type="button" className="menu-button" onClick={() => setMenuOpen(true)} aria-label="Menüyü aç">
            <Menu size={20} strokeWidth={1.6} />
          </button>
        </div>
      </div>

      {/* Original orfoteknik.com inspired full-width 13-department category strip */}
      {departments.length > 0 && (
        <div className="dept-bar-wrap">
          <nav className="dept-bar" aria-label="Kategori menüsü">
            {departments.map((dept) => (
              <Link
                key={dept.slug}
                to={categoryPath(dept.slug)}
                className={activeDeptSlug === dept.slug ? 'dept-bar-link active' : 'dept-bar-link'}
                onMouseEnter={() => openMega(dept.slug)}
                onFocus={() => openMega(dept.slug)}
                onClick={() => setActiveDeptSlug(null)}
                data-af-target="control"
              >
                {dept.title}
              </Link>
            ))}
          </nav>

          {activeDept && (
            <div
              className="mega-menu-panel"
              onMouseEnter={cancelCloseMega}
              onMouseLeave={scheduleCloseMega}
            >
              <div className="mega-menu-inner">
                <div className="mega-menu-col-main">
                  <div className="mega-menu-head">
                    <h3>{activeDept.title}</h3>
                    {activeDept.productCount ? (
                      <span className="mega-menu-count">{activeDept.productCount} ürün</span>
                    ) : null}
                  </div>
                  <div className="mega-sub-grid">
                    {activeDept.subcategories.map((sub) => (
                      <Link
                        key={sub.slug}
                        to={categoryPath(sub.slug)}
                        className="mega-sub-link"
                        onClick={() => setActiveDeptSlug(null)}
                      >
                        <span>{sub.title}</span>
                        <ArrowRight size={13} strokeWidth={1.6} />
                      </Link>
                    ))}
                  </div>
                  <Link
                    to={categoryPath(activeDept.slug)}
                    className="mega-view-all"
                    onClick={() => setActiveDeptSlug(null)}
                  >
                    Tüm {activeDept.title} ürünlerini görüntüle
                    <ArrowRight size={14} strokeWidth={1.6} />
                  </Link>
                </div>

                {activeDept.featuredProduct && (
                  <Link
                    to={productPath(activeDept.featuredProduct.slug)}
                    className="mega-feature-card"
                    onClick={() => setActiveDeptSlug(null)}
                    data-af-target="card"
                  >
                    <div className="mega-feature-img">
                      <img src={activeDept.featuredProduct.image} alt={activeDept.featuredProduct.title} loading="lazy" />
                    </div>
                    <div className="mega-feature-body">
                      <span className="mega-feature-kicker">Öne çıkan ekipman</span>
                      <strong>{activeDept.featuredProduct.title}</strong>
                      {activeDept.featuredProduct.price && (
                        <span className="mega-feature-price">{activeDept.featuredProduct.price}</span>
                      )}
                    </div>
                  </Link>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {drawerOpen && (
        <div className="drawer-overlay" onClick={() => setDrawerOpen(false)}>
          <aside className="drawer-panel" onClick={(event) => event.stopPropagation()} aria-label="Sipariş listesi">
            <div className="drawer-header">
              <div>
                <span className="drawer-kicker">WhatsApp Sipariş & Teklif</span>
                <h2>Sipariş listesi ({count})</h2>
              </div>
              <button type="button" onClick={() => setDrawerOpen(false)} aria-label="Kapat">
                <X size={20} strokeWidth={1.6} />
              </button>
            </div>
            {items.length === 0 ? (
              <div className="drawer-empty">
                <p>Listenizde henüz ekipman bulunmuyor. Ürün sayfalarından ekleyerek tek tıkla Orfo Teknik WhatsApp hattından stok ve sipariş teyidi alabilirsiniz.</p>
                <Link to="/arama" className="button" onClick={() => setDrawerOpen(false)}>Kataloğa göz at</Link>
              </div>
            ) : (
              <>
                <div className="order-items">
                  {items.map((item) => (
                    <div key={item.slug} className="order-item">
                      {item.image && <img src={item.image} alt={item.title} className="order-item-thumb" />}
                      <div className="order-item-info">
                        {item.brand && <span className="order-item-brand">{item.brand}</span>}
                        <Link to={productPath(item.slug)} className="order-item-title" onClick={() => setDrawerOpen(false)}>
                          {item.title}
                        </Link>
                        {item.price && <span className="order-item-price">{item.price}</span>}
                        <div className="order-item-controls">
                          <button type="button" onClick={() => updateQuantity(item.slug, -1)} aria-label="Azalt"><Minus size={13} /></button>
                          <span>{item.quantity}</span>
                          <button type="button" onClick={() => updateQuantity(item.slug, 1)} aria-label="Artır"><Plus size={13} /></button>
                          <button type="button" className="order-item-remove" onClick={() => removeItem(item.slug)} aria-label="Kaldır"><Trash2 size={14} /></button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="order-footer">
                  {subtotal > 0 && (
                    <div className="order-total">
                      <span>Tahmini toplam</span>
                      <strong>{formatTryPrice(subtotal)}</strong>
                    </div>
                  )}
                  <a href={whatsappSummary()} target="_blank" rel="noreferrer" className="button button-primary order-submit">
                    WhatsApp ile sipariş / stok sor
                  </a>
                  <button type="button" className="text-link order-clear" onClick={clearList}>Listeyi temizle</button>
                </div>
              </>
            )}
          </aside>
        </div>
      )}

      {menuOpen && (
        <div className="drawer-overlay" onClick={() => setMenuOpen(false)}>
          <aside className="drawer-panel" onClick={(event) => event.stopPropagation()} aria-label="Menü">
            <div className="drawer-header">
              <h2>Kategoriler & Menü</h2>
              <button type="button" onClick={() => setMenuOpen(false)} aria-label="Kapat">
                <X size={20} strokeWidth={1.6} />
              </button>
            </div>
            <div className="drawer-links">
              <Link to="/" onClick={() => setMenuOpen(false)}>Anasayfa</Link>
              <Link to="/arama" onClick={() => setMenuOpen(false)}>Tüm Katalog</Link>
              <Link to="/markalar" onClick={() => setMenuOpen(false)}>Markalar</Link>
              {departments.map((item) => (
                <Link key={item.slug} to={categoryPath(item.slug)} onClick={() => setMenuOpen(false)}>
                  <span>{item.title}</span>
                  <ArrowRight size={14} strokeWidth={1.6} />
                </Link>
              ))}
              <Link to="/hakkimizda" onClick={() => setMenuOpen(false)}>Hakkımızda</Link>
              <Link to="/kurumsal-satis" onClick={() => setMenuOpen(false)}>Kurumsal Satış</Link>
              <Link to="/iletisim" onClick={() => setMenuOpen(false)}>İletişim</Link>
              <a href={home.contact.phoneHref}>{home.contact.phoneDisplay}</a>
              <a href={home.contact.whatsappHref} target="_blank" rel="noreferrer">WhatsApp {home.contact.whatsappDisplay}</a>
            </div>
          </aside>
        </div>
      )}
    </header>
  );
}