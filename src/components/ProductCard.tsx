import { Camera } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Product } from '../types';
import { productPath, slugToReadableTitle } from '../utils';
import { ResponsiveImage } from './ResponsiveImage';

export function ProductCard({ product }: { product: Product }) {
  const primaryImage = product.image || product.images?.[0];
  const secondaryImage = product.images && product.images.length > 1 && product.images[1] !== primaryImage
    ? product.images[1]
    : undefined;
  const displayTitle = product.title || slugToReadableTitle(product.slug);

  return (
    <article className="product-card" data-af-target="card">
      <Link to={productPath(product.slug)} className="product-card-link" aria-label={displayTitle}>
        <div className="product-stage">
          {primaryImage ? (
            <>
              <ResponsiveImage
                src={primaryImage}
                srcSet={product.imageSrcSet}
                sizes={product.imageSizes}
                width={product.imageWidth}
                height={product.imageHeight}
                alt={displayTitle}
                className="product-img-primary"
              />
              {secondaryImage && (
                <img
                  src={secondaryImage}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  className="product-img-secondary"
                  aria-hidden="true"
                />
              )}
            </>
          ) : (
            <span className="image-unavailable">
              <Camera size={24} strokeWidth={1.5} />
              <span>Görsel hazırlanıyor</span>
            </span>
          )}
          {product.discount && <span className="product-discount-mark">{product.discount}</span>}
        </div>

        <div className="product-card-body">
          <div className="product-meta-row">
            {product.brand ? <span className="product-brand">{product.brand}</span> : <span className="product-brand">Orfo Katalog</span>}
          </div>
          <h3 className="product-title">{displayTitle}</h3>
          <div className="product-prices">
            {product.price ? (
              <>
                <span className="price-new">{product.price}</span>
                {product.oldPrice && product.oldPrice !== product.price && (
                  <span className="price-old">{product.oldPrice}</span>
                )}
              </>
            ) : (
              <span className="price-on-request">Detay ve güncel fiyat</span>
            )}
          </div>
        </div>
      </Link>
    </article>
  );
}