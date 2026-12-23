import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { animate } from 'animejs';
import type { DepartmentSpotlight } from '../types';
import { animateSpotlightCards } from '../homeMotion';
import { categoryPath } from '../utils';
import { ProductCard } from './ProductCard';

export function FocalDepartmentDeck({ spotlights }: { spotlights: DepartmentSpotlight[] }) {
  const [activeIdx, setActiveIdx] = useState(0);
  const gridRef = useRef<HTMLDivElement>(null);
  const needleRef = useRef<HTMLSpanElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);

  const active = spotlights[activeIdx] || spotlights[0];

  useEffect(() => {
    const clean = animateSpotlightCards(gridRef.current);
    return clean;
  }, [activeIdx]);

  useEffect(() => {
    const track = trackRef.current;
    const needle = needleRef.current;
    if (!track || !needle) return;
    const buttons = track.querySelectorAll<HTMLButtonElement>('.focal-stop');
    const targetBtn = buttons[activeIdx];
    if (!targetBtn) return;

    const x = targetBtn.offsetLeft;
    const w = targetBtn.offsetWidth;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      needle.style.transform = `translateX(${x}px)`;
      needle.style.width = `${w}px`;
      return;
    }
    const anim = animate(needle, {
      id: 'Focal vernier move',
      x,
      width: w,
      duration: 420,
      ease: 'outExpo',
    });
    return () => {
      anim.pause();
    };
  }, [activeIdx]);

  if (!spotlights.length || !active) return null;

  return (
    <section className="section focal-deck-section" id="ekipman-haritasi">
      <div className="section-heading">
        <div>
          <span className="section-kicker">Optik ekipman haritası</span>
          <h2>Çekim disiplinine göre seçili ürünler</h2>
        </div>
        <Link to={categoryPath(active.slug)} className="section-action-link" data-af-target="control">
          <span>{active.label} tümü</span>
          <ArrowUpRight size={15} strokeWidth={1.75} />
        </Link>
      </div>

      <div className="focal-ruler-wrap">
        <div ref={trackRef} className="focal-ruler-track" role="tablist" aria-label="Ekipman kategorileri">
          <span ref={needleRef} className="focal-vernier" aria-hidden="true" />
          {spotlights.map((spot, idx) => (
            <button
              key={spot.id}
              type="button"
              role="tab"
              aria-selected={idx === activeIdx}
              className={idx === activeIdx ? 'focal-stop active' : 'focal-stop'}
              onClick={() => setActiveIdx(idx)}
              data-af-target="control"
            >
              <span className="focal-stop-mm">{spot.focal} · {spot.aperture}</span>
              <span className="focal-stop-label">{spot.label}</span>
            </button>
          ))}
        </div>
        <p className="focal-deck-desc">{active.description}</p>
      </div>

      <div ref={gridRef} className="product-grid" key={active.id}>
        {active.products.map((product) => (
          <ProductCard key={product.slug} product={product} />
        ))}
      </div>
    </section>
  );
}