import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useData } from '../data';
import { initIndexScrollReveals } from '../homeMotion';
import { categoryPath } from '../utils';
import type { Product } from '../types';
const CameraLens3DStage = lazy(() => import('../components/CameraLens3DStage').then((m) => ({ default: m.CameraLens3DStage })));
import { CampaignSlider } from '../components/CampaignSlider';
import { FocalDepartmentDeck } from '../components/FocalDepartmentDeck';
import { ProductCard } from '../components/ProductCard';
import { ResponsiveImage } from '../components/ResponsiveImage';
import { SmartLink } from '../components/SmartLink';

const KEY_BRANDS = ['Canon', 'Nikon', 'Sony', 'Fujifilm', 'DJI', 'Kodak', 'Godox', 'Manfrotto', 'Gitzo', 'Blackmagic', 'B+W', 'GoPro', 'Epson', 'SanDisk'];

function ProductSection({
  kicker,
  title,
  products,
  id,
}: {
  kicker: string;
  title: string;
  products: Product[];
  id: string;
}) {
  const [expanded, setExpanded] = useState(false);
  const visible = expanded ? products : products.slice(0, 8);
  const gridId = `${id}-grid`;

  return (
    <section className="section product-section" id={id}>
      <div className="section-heading">
        <div>
          <span className="section-kicker">{kicker}</span>
          <h2>{title}</h2>
        </div>
        <span className="section-meta">{products.length} ürün</span>
      </div>
      <div className="product-grid" id={gridId} data-motion="reveal">
        {visible.map((product) => (
          <ProductCard key={product.slug} product={product} />
        ))}
      </div>
      {products.length > 8 && (
        <div className="section-footer-row">
          <button
            type="button"
            className="button"
            aria-expanded={expanded}
            aria-controls={gridId}
            onClick={() => setExpanded((value) => !value)}
            data-af-target="control"
          >
            {expanded ? 'Daha az göster' : `Tümünü göster (${products.length})`}
          </button>
        </div>
      )}
    </section>
  );
}

export function HomePage() {
  const { home, catalog } = useData();
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!rootRef.current) return;
    return initIndexScrollReveals(rootRef.current);
  }, []);

  if (!home) return null;

  const departments = home.navigation || [];
  const spotlights = home.departmentSpotlights || [];
  const discountedSection = home.productSections[0];
  const bestsellerSection = home.productSections[1];

  return (
    <div ref={rootRef} className="home-page">
      {/* ACT I: Full-viewport Scroll-Driven 3D Camera Lens Showcase (anime.js video flow) */}
      <Suspense fallback={<section className="lens-cinema-track" aria-label={home.tagline}><div className="lens-cinema-sticky" /></section>}>
        <CameraLens3DStage home={home} />
      </Suspense>

      {/* ACT II: Clean Orfo Teknik Online Storefront */}
      <div id="magaza" className="storefront-anchor">
        {/* Visual Department Strip — real product cutouts instead of plain text boxes */}
        {departments.length > 0 && (
          <section className="section visual-cats-section" id="kategoriler" aria-label="Kategoriler">
            <div className="section-heading">
              <div>
                <span className="section-kicker">Mağaza bölümleri</span>
                <h2>Kategoriler</h2>
              </div>
              <span className="section-meta">
                {catalog?.products.length || 738} ürün · {catalog?.categories.length || 206} kategori
              </span>
            </div>
            <div className="visual-cats-grid" data-motion="reveal">
              {departments.map((dept) => (
                <Link
                  key={dept.slug}
                  to={categoryPath(dept.slug)}
                  className="visual-cat-card"
                  data-af-target="card"
                >
                  <div className="visual-cat-media">
                    {dept.previewImage && (
                      <img src={dept.previewImage} alt={dept.title} loading="lazy" decoding="async" />
                    )}
                  </div>
                  <div className="visual-cat-info">
                    <strong>{dept.title}</strong>
                    {dept.productCount ? <span>{dept.productCount} ürün</span> : <span>İncele</span>}
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Full-Width Uncropped Original Campaign Slider */}
        <CampaignSlider home={home} />

        {/* Authorized Brand Strip */}
        <section className="brand-strip" aria-label="Yetkili markalar">
          <div className="brand-strip-inner">
            <span className="brand-strip-label">Yetkili markalar</span>
            <div className="brand-strip-list">
              {KEY_BRANDS.map((brand) => (
                <Link key={brand} to={`/arama?brand=${encodeURIComponent(brand)}`} className="brand-chip" data-af-target="control">
                  {brand}
                </Link>
              ))}
            </div>
            <Link to="/markalar" className="brand-strip-more" data-af-target="control">
              <span>{home.brands?.length || 77} marka</span>
              <ArrowUpRight size={14} strokeWidth={1.75} />
            </Link>
          </div>
        </section>

        {/* Focal Length Equipment Switcher */}
        {spotlights.length > 0 && <FocalDepartmentDeck spotlights={spotlights} />}

        {/* New Launch Editorial Banners */}
        <section className="section launch-section" id="new-products">
          <div className="section-heading">
            <div>
              <span className="section-kicker">Yeni nesil görüntüleme</span>
              <h2>{home.newProductsTitle}</h2>
            </div>
            <span className="section-meta">{home.banners.length} öne çıkan seri</span>
          </div>
          <div className="launch-grid" data-motion="reveal">
            {home.banners.map((banner, index) => (
              <SmartLink
                key={`${banner.image}-${index}`}
                href={banner.href}
                slug={banner.slug}
                className={index === home.banners.length - 1 ? 'launch-tile launch-tile-wide' : 'launch-tile'}
                afTarget="frame"
              >
                <ResponsiveImage
                  src={banner.image}
                  srcSet={banner.srcSet}
                  sizes={banner.sizes}
                  width={banner.width}
                  height={banner.height}
                  alt={banner.alt || home.newProductsTitle}
                />
              </SmartLink>
            ))}
          </div>
        </section>

        {/* Discounted Products */}
        {discountedSection && (
          <ProductSection
            kicker="Avantajlı seçki"
            title={discountedSection.title}
            products={discountedSection.products}
            id="indirimli-urunler"
          />
        )}

        {/* Instax Editorial Band */}
        {home.themeBanners.length > 0 && (
          <section className="section theme-section" aria-label="Instax koleksiyonu">
            <div className="section-heading">
              <div>
                <span className="section-kicker">Anlık baskı sistemleri</span>
                <h2>Instax kameralar, yazıcılar ve filmler</h2>
              </div>
              <Link to={categoryPath('instax-fotograf-makinesi')} className="section-action-link" data-af-target="control">
                <span>Tüm Instax ürünleri</span>
                <ArrowUpRight size={15} strokeWidth={1.75} />
              </Link>
            </div>
            <div className="theme-banner-grid" data-motion="reveal">
              {home.themeBanners.map((banner, index) => (
                <SmartLink
                  key={`${banner.image}-${index}`}
                  href={banner.href}
                  slug={banner.slug}
                  className="theme-banner-link"
                  afTarget="frame"
                >
                  <ResponsiveImage
                    src={banner.image}
                    srcSet={banner.srcSet}
                    sizes={banner.sizes}
                    width={banner.width}
                    height={banner.height}
                    alt={banner.alt || 'Instax'}
                  />
                </SmartLink>
              ))}
            </div>
          </section>
        )}

        {/* Bestsellers */}
        {bestsellerSection && (
          <ProductSection
            kicker="Sık tercih edilenler"
            title={bestsellerSection.title}
            products={bestsellerSection.products}
            id="cok-satan-urunler"
          />
        )}

        {/* Heritage & Shopping Assurances */}
        <section className="section heritage-section" aria-label="Orfo Teknik hakkında">
          <div className="heritage-grid" data-motion="reveal">
            <div className="heritage-lead">
              <span className="section-kicker">Ankara Çankaya · 2004’ten beri</span>
              <h2>{home.brandStory?.title || home.limitedText}</h2>
              <div className="heritage-links">
                <Link to="/hakkimizda" className="button" data-af-target="control">Hakkımızda</Link>
                <Link to="/kurumsal-satis" className="button" data-af-target="control">Kurumsal satış</Link>
                <Link to="/iletisim" className="text-link">Mağaza & iletişim</Link>
              </div>
            </div>
            <div className="heritage-body">
              {(home.brandStory?.paragraphs || []).map((paragraph, idx) => (
                <p key={idx}>{paragraph}</p>
              ))}
              <div className="heritage-facts">
                <div>
                  <span>Merkez</span>
                  <strong>Özveren Cad. No:5/B, Çankaya / Ankara</strong>
                </div>
                <div>
                  <span>Şube</span>
                  <strong>Adana Şube & İç Anadolu / Akdeniz Bayilikleri</strong>
                </div>
                <div>
                  <span>Kargo</span>
                  <strong>17:00’a kadar aynı gün · 2.000 TL üzeri ücretsiz</strong>
                </div>
              </div>
            </div>
          </div>

          <div className="shopping-grid">
            {home.shoppingBanners.map((banner) => (
              <div className="shopping-item" key={banner.title}>
                <ResponsiveImage src={banner.image} width={banner.width} height={banner.height} alt={banner.title} />
                <div>
                  <h3>{banner.title}</h3>
                  <p>{banner.subtitle}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}