import { useEffect, useRef } from 'react';

const CORNER_SIZE = 12;
const IDLE_HALF = 11;

export function AutofocusCursor() {
  const layerRef = useRef<HTMLDivElement>(null);
  const dotRef = useRef<HTMLDivElement>(null);
  const pulseRef = useRef<HTMLDivElement>(null);
  const tlRef = useRef<HTMLDivElement>(null);
  const trRef = useRef<HTMLDivElement>(null);
  const brRef = useRef<HTMLDivElement>(null);
  const blRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const finePointer = window.matchMedia('(pointer: fine)').matches;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!finePointer || reducedMotion) return;

    const layer = layerRef.current;
    const dot = dotRef.current;
    const pulse = pulseRef.current;
    const tl = tlRef.current;
    const tr = trRef.current;
    const br = brRef.current;
    const bl = blRef.current;
    if (!layer || !dot || !pulse || !tl || !tr || !br || !bl) return;

    let visible = false;
    let overTextInput = false;
    let lockedEl: HTMLElement | null = null;
    let pressed = false;
    let pulseScale = 0;
    let pulseAlpha = 0;
    let rafId = 0;

    let mouseX = window.innerWidth / 2;
    let mouseY = window.innerHeight / 2;
    let dotX = mouseX;
    let dotY = mouseY;

    let cTL = { x: mouseX - IDLE_HALF, y: mouseY - IDLE_HALF };
    let cTR = { x: mouseX + IDLE_HALF, y: mouseY - IDLE_HALF };
    let cBR = { x: mouseX + IDLE_HALF, y: mouseY + IDLE_HALF };
    let cBL = { x: mouseX - IDLE_HALF, y: mouseY + IDLE_HALF };
    let idleAngle = 0;
    let currentAngle = 0;

    const syncVisibility = (nextVisible: boolean) => {
      visible = nextVisible;
      layer.dataset.visible = nextVisible ? 'true' : 'false';
      document.body.classList.toggle('af-cursor-active', nextVisible);
    };

    const isTextControl = (el: Element | null): boolean => {
      if (!el) return false;
      return Boolean(el.closest('input:not([type="checkbox"]):not([type="radio"]):not([type="button"]):not([type="submit"]), textarea, [contenteditable="true"]'));
    };

    const findTarget = (el: Element | null): HTMLElement | null => {
      if (!el || isTextControl(el)) return null;
      return el.closest<HTMLElement>('[data-af-target]');
    };

    const refreshTargetAtPointer = () => {
      const under = document.elementFromPoint(mouseX, mouseY);
      if (isTextControl(under)) {
        overTextInput = true;
        lockedEl = null;
        layer.dataset.locked = 'false';
        syncVisibility(false);
        return;
      }
      overTextInput = false;
      if (!visible) {
        dotX = mouseX;
        dotY = mouseY;
        syncVisibility(true);
      }
      const target = findTarget(under);
      if (target !== lockedEl) {
        lockedEl = target;
        layer.dataset.locked = target ? 'true' : 'false';
        layer.dataset.kind = target?.dataset.afTarget || '';
      }
    };

    const onPointerMove = (event: PointerEvent | MouseEvent) => {
      mouseX = event.clientX;
      mouseY = event.clientY;
      // Snap cleanly if returning from outside window or after input focus
      if (!visible && !overTextInput) {
        dotX = mouseX;
        dotY = mouseY;
        cTL = { x: mouseX - IDLE_HALF, y: mouseY - IDLE_HALF };
        cTR = { x: mouseX + IDLE_HALF, y: mouseY - IDLE_HALF };
        cBR = { x: mouseX + IDLE_HALF, y: mouseY + IDLE_HALF };
        cBL = { x: mouseX - IDLE_HALF, y: mouseY + IDLE_HALF };
      }
      refreshTargetAtPointer();
    };

    const onPointerDown = (event: PointerEvent | MouseEvent) => {
      mouseX = event.clientX;
      mouseY = event.clientY;
      pressed = true;
      layer.dataset.pressed = 'true';
      refreshTargetAtPointer();
      // Shutter confirmation pulse (always runs without hiding cursor)
      pulseScale = 0.55;
      pulseAlpha = 0.65;
    };

    const onPointerUp = () => {
      pressed = false;
      layer.dataset.pressed = 'false';
      // Re-verify target right after click (e.g. route change / drawer open)
      window.requestAnimationFrame(refreshTargetAtPointer);
    };

    const onScroll = () => {
      if (visible && !overTextInput) {
        refreshTargetAtPointer();
      }
    };

    const onDocumentLeave = (event: MouseEvent) => {
      if (event.relatedTarget === null) {
        lockedEl = null;
        layer.dataset.locked = 'false';
        syncVisibility(false);
      }
    };

    const onDocumentEnter = (event: MouseEvent) => {
      mouseX = event.clientX;
      mouseY = event.clientY;
      overTextInput = false;
      refreshTargetAtPointer();
    };

    const tick = () => {
      if (visible && !overTextInput) {
        if (lockedEl && !lockedEl.isConnected) {
          lockedEl = null;
          layer.dataset.locked = 'false';
        }

        const dotEase = 0.44;
        dotX += (mouseX - dotX) * dotEase;
        dotY += (mouseY - dotY) * dotEase;
        dot.style.transform = `translate3d(${dotX}px, ${dotY}px, 0) translate(-50%, -50%) scale(${pressed ? 0.68 : 1})`;

        if (pulseAlpha > 0.01) {
          pulseScale += (2.4 - pulseScale) * 0.2;
          pulseAlpha *= 0.82;
          pulse.style.opacity = `${pulseAlpha}`;
          pulse.style.transform = `translate3d(${dotX}px, ${dotY}px, 0) translate(-50%, -50%) scale(${pulseScale})`;
        } else if (pulse.style.opacity !== '0') {
          pulse.style.opacity = '0';
        }

        let tTL: { x: number; y: number };
        let tTR: { x: number; y: number };
        let tBR: { x: number; y: number };
        let tBL: { x: number; y: number };
        let targetAngle = 0;

        if (lockedEl) {
          const rect = lockedEl.getBoundingClientRect();
          if (rect.width < 4 || rect.height < 4 || rect.bottom < 0 || rect.top > window.innerHeight) {
            lockedEl = null;
            layer.dataset.locked = 'false';
          } else {
            const kind = lockedEl.dataset.afTarget;
            const basePad = kind === 'control' ? 3 : 4;
            const pad = pressed ? basePad - 3 : basePad;

            const relX = Math.max(-1, Math.min(1, ((mouseX - rect.left) / rect.width) * 2 - 1));
            const relY = Math.max(-1, Math.min(1, ((mouseY - rect.top) / rect.height) * 2 - 1));
            const shiftX = relX * 2;
            const shiftY = relY * 2;

            tTL = { x: rect.left - pad + shiftX, y: rect.top - pad + shiftY };
            tTR = { x: rect.right + pad + shiftX, y: rect.top - pad + shiftY };
            tBR = { x: rect.right + pad + shiftX, y: rect.bottom + pad + shiftY };
            tBL = { x: rect.left - pad + shiftX, y: rect.bottom + pad + shiftY };
            targetAngle = 0;

            const ease = 0.28;
            cTL.x += (tTL.x - cTL.x) * ease;
            cTL.y += (tTL.y - cTL.y) * ease;
            cTR.x += (tTR.x - cTR.x) * ease;
            cTR.y += (tTR.y - cTR.y) * ease;
            cBR.x += (tBR.x - cBR.x) * ease;
            cBR.y += (tBR.y - cBR.y) * ease;
            cBL.x += (tBL.x - cBL.x) * ease;
            cBL.y += (tBL.y - cBL.y) * ease;

            const deltaAngle = ((targetAngle - currentAngle + 540) % 360) - 180;
            currentAngle += deltaAngle * 0.3;

            tl.style.transform = `translate3d(${cTL.x}px, ${cTL.y}px, 0) rotate(${currentAngle}deg)`;
            tr.style.transform = `translate3d(${cTR.x - CORNER_SIZE}px, ${cTR.y}px, 0) rotate(${currentAngle}deg)`;
            br.style.transform = `translate3d(${cBR.x - CORNER_SIZE}px, ${cBR.y - CORNER_SIZE}px, 0) rotate(${currentAngle}deg)`;
            bl.style.transform = `translate3d(${cBL.x}px, ${cBL.y - CORNER_SIZE}px, 0) rotate(${currentAngle}deg)`;
            rafId = window.requestAnimationFrame(tick);
            return;
          }
        }

        idleAngle = (idleAngle + 0.45) % 360;
        const r = pressed ? IDLE_HALF - 3 : IDLE_HALF;
        const rad = (idleAngle * Math.PI) / 180;
        const cos = Math.cos(rad);
        const sin = Math.sin(rad);
        const rot = (ox: number, oy: number) => ({
          x: dotX + ox * cos - oy * sin,
          y: dotY + ox * sin + oy * cos,
        });
        tTL = rot(-r, -r);
        tTR = rot(r, -r);
        tBR = rot(r, r);
        tBL = rot(-r, r);
        targetAngle = idleAngle;

        const ease = 0.36;
        cTL.x += (tTL.x - cTL.x) * ease;
        cTL.y += (tTL.y - cTL.y) * ease;
        cTR.x += (tTR.x - cTR.x) * ease;
        cTR.y += (tTR.y - cTR.y) * ease;
        cBR.x += (tBR.x - cBR.x) * ease;
        cBR.y += (tBR.y - cBR.y) * ease;
        cBL.x += (tBL.x - cBL.x) * ease;
        cBL.y += (tBL.y - cBL.y) * ease;

        const deltaAngle = ((targetAngle - currentAngle + 540) % 360) - 180;
        currentAngle += deltaAngle * 0.36;

        tl.style.transform = `translate3d(${cTL.x}px, ${cTL.y}px, 0) rotate(${currentAngle}deg)`;
        tr.style.transform = `translate3d(${cTR.x - CORNER_SIZE}px, ${cTR.y}px, 0) rotate(${currentAngle}deg)`;
        br.style.transform = `translate3d(${cBR.x - CORNER_SIZE}px, ${cBR.y - CORNER_SIZE}px, 0) rotate(${currentAngle}deg)`;
        bl.style.transform = `translate3d(${cBL.x}px, ${cBL.y - CORNER_SIZE}px, 0) rotate(${currentAngle}deg)`;
      }
      rafId = window.requestAnimationFrame(tick);
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('mousemove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('pointerup', onPointerUp, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true, capture: true });
    document.addEventListener('mouseleave', onDocumentLeave);
    document.addEventListener('mouseenter', onDocumentEnter);
    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('mousemove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('scroll', onScroll, { capture: true });
      document.removeEventListener('mouseleave', onDocumentLeave);
      document.removeEventListener('mouseenter', onDocumentEnter);
      document.body.classList.remove('af-cursor-active');
    };
  }, []);

  return (
    <div ref={layerRef} className="af-cursor" data-visible="false" data-locked="false" aria-hidden="true">
      <div ref={dotRef} className="af-cursor-dot" />
      <div ref={pulseRef} className="af-cursor-pulse" />
      <div ref={tlRef} className="af-corner af-corner-tl" />
      <div ref={trRef} className="af-corner af-corner-tr" />
      <div ref={brRef} className="af-corner af-corner-br" />
      <div ref={blRef} className="af-corner af-corner-bl" />
    </div>
  );
}