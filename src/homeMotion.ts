import { animate, stagger } from 'animejs';

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function animateCampaignFrame(element: HTMLElement | null) {
  if (!element || prefersReducedMotion()) return () => {};
  const anim = animate(element, {
    id: 'Campaign frame enter',
    opacity: { from: 0.35, to: 1 },
    scale: { from: 1.018, to: 1 },
    duration: 460,
    ease: 'out(4)',
  });
  return () => {
    anim.pause();
  };
}

export function animateSpotlightCards(container: HTMLElement | null) {
  if (!container || prefersReducedMotion()) return () => {};
  const cards = container.querySelectorAll<HTMLElement>('.product-card');
  if (!cards.length) return () => {};
  const anim = animate(cards, {
    id: 'Spotlight cards stagger',
    opacity: { from: 0, to: 1 },
    y: { from: 14, to: 0 },
    duration: 420,
    delay: stagger(45),
    ease: 'out(3)',
  });
  return () => {
    anim.pause();
  };
}

export function initIndexScrollReveals(scope: HTMLElement) {
  if (prefersReducedMotion()) return () => {};
  const targets = Array.from(scope.querySelectorAll<HTMLElement>('[data-motion="reveal"]'));
  if (!targets.length) return () => {};

  const seen = new WeakSet<HTMLElement>();
  const observer = new IntersectionObserver(
    (entries) => {
      const entering: HTMLElement[] = [];
      for (const entry of entries) {
        if (entry.isIntersecting) {
          const el = entry.target as HTMLElement;
          if (!seen.has(el)) {
            seen.add(el);
            entering.push(el);
            observer.unobserve(el);
          }
        }
      }
      if (entering.length) {
        animate(entering, {
          id: 'Section reveal',
          opacity: { from: 0, to: 1 },
          y: { from: 16, to: 0 },
          duration: 480,
          delay: stagger(55),
          ease: 'out(3)',
        });
      }
    },
    { threshold: 0.08, rootMargin: '0px 0px -40px 0px' },
  );

  for (const el of targets) {
    const rect = el.getBoundingClientRect();
    if (rect.top > window.innerHeight * 0.96) {
      el.style.opacity = '0';
      observer.observe(el);
    }
  }

  return () => {
    observer.disconnect();
    for (const el of targets) {
      el.style.opacity = '';
      el.style.transform = '';
    }
  };
}