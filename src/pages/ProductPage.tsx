import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ExternalLink,
  MessageCircle,
  Package,
  Plus,
  ShieldCheck,
  Truck,
  X,
  ZoomIn,
} from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { animate } from 'animejs';
import { getProduct } from '../api';
import { useData } from '../data';
import { useOrderList } from '../orderList';
import { parseProductDescription } from '../productDescription';
import type { ProductDetail } from '../types';
import { buildWhatsappHref, categoryPath } from '../utils';
import { PageState } from '../components/PageState';
import { ProductCard } from '../components/ProductCard';

type TabKey = 'overview' | 'specs' | 'shipping';

export function ProductPage() {
  const { slug = '' } = useParams();
  const { home, catalog } = useData();
  const { addItem } = useOrderList();
  const [detail, setDetail] = useState<ProductDetail | null>(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [activeImage, setActiveImage] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<TabKey>('overview');
  const [expandedLong, setExpandedLong] = useState(false);
  const tabBodyRef = useRef<HTMLDivElement>(null);
  const summary = catalog?.products.find((product) => product.slug === slug);

  useEffect(() => {
    let active = true;
    setDetail(null);
    setError('');
    setActiveImage(0);
    setLightboxOpen(false);
    setActiveTab('overview');
    setExpandedLong(false);
    getProduct(slug)
      .then((value) => { if (active) setDetail(value); })
      .catch((reason: unknown) => { if (active) setError(reason instanceof Error ? reason.message : 'Ürün alınamadı'); });
    return () => { active = false; };
  }, [slug, attempt]);

  const effectiveDetail: ProductDetail | null = useMemo(() => {
    if (detail) return detail;
    if (!summary) return null;
    return {
      kind: 'product',
      slug,
      title: summary.title || slug.replace(/-/g, ' '),
      price: summary.price || '',
      oldPrice: summary.oldPrice && summary.oldPrice !== summary.price ? summary.oldPrice : '',
      brand: summary.brand || '',
      description: [],
      specifications: [],
      categories: summary.categorySlug ? [{ slug: summary.categorySlug, title: summary.categorySlug.replace(/-/g, ' '), url: '' }] : [],
      images: summary.images?.length ? summary.images : summary.image ? [summary.image] : [],
      shipping: home?.shipping || '',
      sourceUrl: summary.url || `https://www.orfoteknik.com/urun/${slug}`,
      scrapedAt: '',
    };
  }, [detail, summary, slug, home?.shipping]);

  const parsed = useMemo(() => {
    if (!effectiveDetail) return null;
    return parseProductDescription(effectiveDetail.title, effectiveDetail.description);
  }, [effectiveDetail]);

  const images = useMemo(() => {
    if (!effectiveDetail) return [];
    const list = effectiveDetail.images.length
      ? effectiveDetail.images
      : summary?.images?.length
        ? summary.images
        : summary?.image
          ? [summary.image]
          : [];
    return [...new Set(list)];
  }, [effectiveDetail, summary]);

  // Subtle anime.js transition when switching product detail tabs
  useEffect(() => {
    if (!tabBodyRef.current) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const anim = animate(tabBodyRef.current, {
      id: 'Product tab transition',
      opacity: { from: 0.35, to: 1 },
      y: { from: 8, to: 0 },
      duration: 280,
      ease: 'outExpo',
    });
    return () => {
      anim.pause();
    };
  }, [activeTab]);

  // Keyboard navigation in gallery lightbox
  useEffect(() => {
    if (!lightboxOpen || images.length < 2) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxOpen(false);
      if (e.key === 'ArrowRight') setActiveImage((i) => (i + 1) % images.length);
      if (e.key === 'ArrowLeft') setActiveImage((i) => (i - 1 + images.length) % images.length);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxOpen, images.length]);

  const relatedProducts = useMemo(() => {
    if (!catalog) return [];
    const targetBrand = (detail?.brand || summary?.brand || '').toLocaleLowerCase('tr');
    const targetCat = detail?.categories[0]?.slug || summary?.categorySlug || '';
    return catalog.products
      .filter((p) => p.slug !== slug && Boolean(p.price) && Boolean(p.title))
      .filter((p) =>
        (targetBrand && (p.brand || '').toLocaleLowerCase('tr') === targetBrand) ||
        (targetCat && p.categorySlug === targetCat),
      )
      .slice(0, 4);
  }, [catalog, detail, summary, slug]);

  if (error && !effectiveDetail) {
    return <PageState title={summary?.title || slug} message={error} error onRetry={() => setAttempt((value) => value + 1)} />;
  }
  if (!effectiveDetail || !parsed) {
    return <PageState title={summary?.title || slug} message="Ürün yükleniyor" />;
  }
  const activeDetail = effectiveDetail;

  const currentImage = images[activeImage] || images[0];
  const hasDiscount = Boolean(activeDetail.oldPrice && activeDetail.oldPrice !== activeDetail.price);
  const hasSpecs = activeDetail.specifications.length > 0 || parsed.technicalBullets.length > 0 || parsed.boxContents.length > 0;
  const visibleSections = expandedLong ? parsed.sections : parsed.sections.slice(0, 1);
  const hasMoreLongContent = parsed.sections.length > 1;

  const whatsappLink = buildWhatsappHref(
    `Merhaba Orfo Teknik, "${activeDetail.title}"${activeDetail.price ? ` (${activeDetail.price})` : ''} ürünü için stok ve sipariş bilgisi almak istiyorum.\n${activeDetail.sourceUrl}`,
    home?.contact.whatsappHref,
  );

  return (
    <div className="product-page-shell">
      {/* Compact Dark Studio Breadcrumb Band */}
      <div className="page-band-compact">
        <div className="page-band-inner">
          <nav className="breadcrumbs-dark" aria-label="Sayfa yolu">
            <Link to="/">Anasayfa</Link>
            {activeDetail.categories.map((category) => (
              <span key={category.slug}>
                <span>/</span>
                <Link to={categoryPath(category.slug)}>{category.title}</Link>
              </span>
            ))}
            <span>/</span>
            <span className="crumb-current">{activeDetail.title}</span>
          </nav>
        </div>
      </div>

      <section className="section inner-page product-page">
        <div className="pdp-grid">
          {/* Left: Studio Gallery with Vertical Thumbs + Lightbox */}
          <div className="pdp-gallery-col">
            {images.length > 1 && (
              <div className="pdp-thumbs-rail" aria-label="Ürün görselleri">
                {images.map((image, index) => (
                  <button
                    key={image}
                    type="button"
                    className={index === activeImage ? 'pdp-thumb active' : 'pdp-thumb'}
                    onClick={() => setActiveImage(index)}
                    aria-label={`${index + 1}. görsel`}
                    data-af-target="control"
                  >
                    <img src={image} alt="" decoding="async" />
                  </button>
                ))}
              </div>
            )}

            <div className="pdp-stage-wrap">
              <div
                className="pdp-stage"
                onClick={() => currentImage && setLightboxOpen(true)}
                data-af-target="frame"
              >
                {currentImage ? (
                  <img src={currentImage} alt={activeDetail.title} className="pdp-main-img" />
                ) : (
                  <span className="image-unavailable">
                    <Camera size={32} strokeWidth={1.5} />
                    <span>Görsel bulunmuyor</span>
                  </span>
                )}
                {currentImage && (
                  <button
                    type="button"
                    className="gallery-zoom-btn"
                    onClick={(e) => { e.stopPropagation(); setLightboxOpen(true); }}
                    aria-label="Görseli büyüt"
                  >
                    <ZoomIn size={16} strokeWidth={1.6} />
                  </button>
                )}
                {images.length > 1 && (
                  <span className="pdp-img-counter">
                    {String(activeImage + 1).padStart(2, '0')} / {String(images.length).padStart(2, '0')}
                  </span>
                )}
              </div>
              {images.length > 1 && (
                <div className="pdp-stage-nav">
                  <button
                    type="button"
                    onClick={() => setActiveImage((i) => (i - 1 + images.length) % images.length)}
                    aria-label="Önceki görsel"
                    data-af-target="control"
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveImage((i) => (i + 1) % images.length)}
                    aria-label="Sonraki görsel"
                    data-af-target="control"
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Right: Sticky Purchase & Summary Card */}
          <aside className="pdp-buy-col">
            <div className="pdp-buy-card">
              <div className="pdp-meta-head">
                {activeDetail.brand && (
                  <Link to={`/arama?brand=${encodeURIComponent(activeDetail.brand)}`} className="pdp-brand-chip">
                    {activeDetail.brand}
                  </Link>
                )}
                {activeDetail.categories[0] && (
                  <Link to={categoryPath(activeDetail.categories[0].slug)} className="pdp-cat-chip">
                    {activeDetail.categories[0].title}
                  </Link>
                )}
              </div>

              <h1>{activeDetail.title}</h1>

              <div className="pdp-price-block">
                {activeDetail.price && <span className="pdp-price-now">{activeDetail.price}</span>}
                {hasDiscount && <span className="pdp-price-old">{activeDetail.oldPrice}</span>}
              </div>

              {/* Clean short intro sentence (never a giant wall!) */}
              {parsed.lead && <p className="pdp-lead-summary">{parsed.lead}</p>}

              {/* Auto-extracted concise camera/drone quick specs */}
              {parsed.quickSpecs.length > 0 && (
                <div className="pdp-quick-specs">
                  {parsed.quickSpecs.map((spec) => (
                    <div key={spec.label} className="pdp-spec-chip">
                      <span>{spec.label}</span>
                      <strong>{spec.value}</strong>
                    </div>
                  ))}
                </div>
              )}

              <div className="pdp-actions">
                <a
                  href={whatsappLink}
                  target="_blank"
                  rel="noreferrer"
                  className="button button-primary pdp-btn-full"
                  data-af-target="control"
                >
                  <MessageCircle size={16} strokeWidth={1.75} />
                  <span>WhatsApp ile sipariş / stok sor</span>
                </a>
                <button
                  type="button"
                  className="button pdp-btn-full"
                  onClick={() =>
                    addItem({
                      slug: activeDetail.slug,
                      title: activeDetail.title,
                      brand: activeDetail.brand,
                      price: activeDetail.price,
                      image: currentImage,
                      sourceUrl: activeDetail.sourceUrl,
                    })
                  }
                  data-af-target="control"
                >
                  <Plus size={16} strokeWidth={1.75} />
                  <span>Sipariş listesine ekle</span>
                </button>
              </div>

              <div className="pdp-trust-list">
                <div>
                  <Truck size={15} strokeWidth={1.6} />
                  <span>17:00’a kadar aynı gün kargo · 2.000 TL üzeri ücretsiz</span>
                </div>
                <div>
                  <ShieldCheck size={15} strokeWidth={1.6} />
                  <span>Orfo Teknik güvencesi · 256bit SSL & resmi fatura</span>
                </div>
                <div>
                  <Package size={15} strokeWidth={1.6} />
                  <span>Özenli ve darbeye dayanıklı kamera paketleme</span>
                </div>
              </div>

              <a className="source-link pdp-source" href={activeDetail.sourceUrl} target="_blank" rel="noreferrer">
                <span>Orijinal ürün sayfası (orfoteknik.com)</span>
                <ExternalLink size={13} strokeWidth={1.6} />
              </a>
            </div>
          </aside>
        </div>

        {/* Clean Tabbed Editorial Details (Zero ugly 4500-char text wall!) */}
        <section className="pdp-tabs-section">
          <div className="pdp-tabs-bar" role="tablist" aria-label="Ürün bilgileri">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'overview'}
              className={activeTab === 'overview' ? 'pdp-tab active' : 'pdp-tab'}
              onClick={() => setActiveTab('overview')}
              data-af-target="control"
            >
              Öne çıkanlar & açıklama
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'specs'}
              className={activeTab === 'specs' ? 'pdp-tab active' : 'pdp-tab'}
              onClick={() => setActiveTab('specs')}
              data-af-target="control"
            >
              Teknik özellikler{hasSpecs ? ' & kutu içeriği' : ''}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'shipping'}
              className={activeTab === 'shipping' ? 'pdp-tab active' : 'pdp-tab'}
              onClick={() => setActiveTab('shipping')}
              data-af-target="control"
            >
              Kargo, garanti & iade
            </button>
          </div>

          <div ref={tabBodyRef} className="pdp-tab-panel">
            {activeTab === 'overview' && (
              <div className="pdp-overview-layout">
                {parsed.highlights.length > 0 && (
                  <div className="pdp-highlights-box">
                    <h2>Öne çıkan özellikler</h2>
                    <ul className="pdp-highlights-list">
                      {parsed.highlights.map((item, idx) => (
                        <li key={idx}>
                          <Check size={15} strokeWidth={2} />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="pdp-prose-col">
                  {parsed.sections.length > 0 ? (
                    <>
                      {visibleSections.map((sec, idx) => (
                        <div key={idx} className="pdp-prose-block">
                          {sec.heading && <h3>{sec.heading}</h3>}
                          {sec.paragraphs.map((p, pIdx) => (
                            <p key={pIdx}>{p}</p>
                          ))}
                        </div>
                      ))}
                      {hasMoreLongContent && (
                        <button
                          type="button"
                          className="pdp-expand-btn"
                          onClick={() => setExpandedLong((v) => !v)}
                          data-af-target="control"
                        >
                          <span>{expandedLong ? 'Açıklamayı daralt' : 'Devamını oku'}</span>
                          {expandedLong ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                        </button>
                      )}
                    </>
                  ) : (
                    !parsed.highlights.length && (
                      <p className="empty-message">Bu ürün için ayrıntılı açıklama henüz eklenmemiştir. WhatsApp hattımızdan teknik bilgi alabilirsiniz.</p>
                    )
                  )}
                </div>
              </div>
            )}

            {activeTab === 'specs' && (
              <div className="pdp-specs-layout">
                {activeDetail.specifications.length > 0 && (
                  <table className="pdp-specs-table">
                    <tbody>
                      {activeDetail.specifications.map((spec) => (
                        <tr key={spec.title}>
                          <th>{spec.title}</th>
                          <td>{spec.content}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}

                {parsed.technicalBullets.length > 0 && (
                  <div className="pdp-specs-card">
                    <h3>Teknik ayrıntılar</h3>
                    <ul>
                      {parsed.technicalBullets.map((item, idx) => (
                        <li key={idx}>{item}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {parsed.boxContents.length > 0 && (
                  <div className="pdp-specs-card">
                    <h3>Kutu içeriği</h3>
                    <ul>
                      {parsed.boxContents.map((item, idx) => (
                        <li key={idx}>{item}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {!activeDetail.specifications.length && !parsed.technicalBullets.length && !parsed.boxContents.length && (
                  <p className="empty-message">
                    Resmi tablo bilgisi bulunmuyor. Model özellikleri için <a href={activeDetail.sourceUrl} target="_blank" rel="noreferrer" className="text-link">orijinal sayfayı</a> inceleyebilir veya WhatsApp üzerinden destek alabilirsiniz.
                  </p>
                )}
              </div>
            )}

            {activeTab === 'shipping' && (
              <div className="pdp-shipping-grid">
                <div className="pdp-info-tile">
                  <Truck size={20} strokeWidth={1.6} />
                  <h3>Aynı gün kargo</h3>
                  <p>{activeDetail.shipping || '2.000 TL ve üzeri alışverişlerde ücretsiz kargo. 17:00’a kadar verilen siparişler aynı gün kargolanır.'}</p>
                </div>
                <div className="pdp-info-tile">
                  <ShieldCheck size={20} strokeWidth={1.6} />
                  <h3>14 gün cayma ve iade hakkı</h3>
                  <p>Bandrolü, koruma bandı ve orijinal ambalajı açılmamış ürünler teslim tarihinden itibaren 14 gün içinde eksiksiz fatura ile iade edilebilir.</p>
                </div>
                <div className="pdp-info-tile">
                  <Package size={20} strokeWidth={1.6} />
                  <h3>Yetkili servis ve garanti</h3>
                  <p>Distribütör garantili ürünlerde arıza durumunda yetkili servis desteği sağlanır. Ankara Çankaya mağazamızdan doğrudan bilgi alabilirsiniz.</p>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Related Products */}
        {relatedProducts.length > 0 && (
          <section className="product-related">
            <div className="section-heading">
              <div>
                <span className="section-kicker">Katalogdan devam et</span>
                <h2>Benzer ekipmanlar</h2>
              </div>
            </div>
            <div className="product-grid">
              {relatedProducts.map((product) => (
                <ProductCard key={product.slug} product={product} />
              ))}
            </div>
          </section>
        )}
      </section>

      {/* Fullscreen Lightbox Gallery */}
      {lightboxOpen && currentImage && (
        <div className="pdp-lightbox" onClick={() => setLightboxOpen(false)} role="dialog" aria-modal="true" aria-label="Ürün görseli">
          <button type="button" className="lightbox-close" onClick={() => setLightboxOpen(false)} aria-label="Kapat">
            <X size={22} />
          </button>
          {images.length > 1 && (
            <button
              type="button"
              className="lightbox-arrow left"
              onClick={(e) => { e.stopPropagation(); setActiveImage((i) => (i - 1 + images.length) % images.length); }}
              aria-label="Önceki görsel"
            >
              <ChevronLeft size={24} />
            </button>
          )}
          <img src={currentImage} alt={activeDetail.title} onClick={(e) => e.stopPropagation()} />
          {images.length > 1 && (
            <button
              type="button"
              className="lightbox-arrow right"
              onClick={(e) => { e.stopPropagation(); setActiveImage((i) => (i + 1) % images.length); }}
              aria-label="Sonraki görsel"
            >
              <ChevronRight size={24} />
            </button>
          )}
        </div>
      )}
    </div>
  );
}