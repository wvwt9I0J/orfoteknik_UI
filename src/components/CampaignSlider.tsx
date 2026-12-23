import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { animate } from 'animejs';
import type { HomeData } from '../types';
import { ResponsiveImage } from './ResponsiveImage';
import { SmartLink } from './SmartLink';

export function CampaignSlider({ home }: { home: HomeData }) {
  const slides = home.hero;
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const frameRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const img = frameRef.current?.querySelector<HTMLElement>('.store-slider-img');
    if (!img) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;
    const anim = animate(img, {
      id: 'Campaign slide transition',
      opacity: { from: 0.45, to: 1 },
      scale: { from: 1.015, to: 1 },
      duration: 420,
      ease: 'outExpo',
    });
    return () => {
      anim.pause();
    };
  }, [active]);

  useEffect(() => {
    if (paused || slides.length < 2) return;
    const duration = 5600;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const progAnim = !reduced && progressRef.current
      ? animate(progressRef.current, { id: 'Campaign progress', scaleX: { from: 0, to: 1 }, duration, ease: 'linear' })
      : null;
    const timer = window.setTimeout(() => setActive((i) => (i + 1) % slides.length), duration);
    return () => {
      window.clearTimeout(timer);
      progAnim?.pause();
    };
  }, [active, paused, slides.length]);

  if (!slides.length) return null;
  const slide = slides[active];

  return (
    <section
      className="section store-slider-section"
      aria-label="Kampanyalar"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="section-heading">
        <div>
          <span className="section-kicker">Güncel kampanyalar</span>
          <h2>Öne çıkan vitrin</h2>
        </div>
        <div className="slider-controls-top">
          <span className="section-meta">{String(active + 1).padStart(2, '0')} / {String(slides.length).padStart(2, '0')}</span>
          <button type="button" onClick={() => setActive((i) => (i - 1 + slides.length) % slides.length)} aria-label="Önceki kampanya" data-af-target="control">
            <ArrowLeft size={15} strokeWidth={1.7} />
          </button>
          <button type="button" onClick={() => setActive((i) => (i + 1) % slides.length)} aria-label="Sonraki kampanya" data-af-target="control">
            <ArrowRight size={15} strokeWidth={1.7} />
          </button>
        </div>
      </div>

      <div ref={frameRef} className="store-slider-frame">
        <SmartLink href={slide.href} slug={slide.slug} className="store-slider-link" ariaLabel={slide.label || home.name} afTarget="frame">
          <ResponsiveImage
            key={slide.image}
            src={slide.image}
            srcSet={slide.srcSet}
            sizes="(max-width: 820px) 100vw, 1376px"
            width={slide.width}
            height={slide.height}
            alt={slide.label || home.name}
            className="store-slider-img"
            loading="eager"
          />
        </SmartLink>
      </div>

      <div className="store-slider-progress" aria-hidden="true">
        <div key={active} ref={progressRef} className="store-slider-progress-fill" />
      </div>

      <div className="store-slider-thumbs" aria-label="Kampanya seçimi">
        {slides.map((item, idx) => (
          <button
            key={item.image}
            type="button"
            className={idx === active ? 'store-thumb active' : 'store-thumb'}
            onClick={() => setActive(idx)}
            aria-label={`${idx + 1}. kampanya`}
            data-af-target="control"
          >
            <ResponsiveImage src={item.image} srcSet={item.srcSet} sizes="84px" width={item.width} height={item.height} alt="" />
          </button>
        ))}
      </div>
    </section>
  );
}