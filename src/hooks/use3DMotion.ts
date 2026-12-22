import { useEffect, type RefObject } from 'react';

const TILT_SELECTOR = '.task-card, .library-book, .studio-note, .workspace-metric, .card-3d-tilt';
const MAX_TILT_DEG = 4.2;

/**
 * Lightweight event-delegated 3D perspective tilt & cursor spotlight engine.
 * Only touches the single card currently under the cursor (zero idle GPU layers)
 * and immediately steps aside on pointerdown / drag.
 */
export function use3DMotion(containerRef: RefObject<HTMLElement | null>, enabled: boolean) {
  useEffect(() => {
    const container = containerRef.current;
    if (!container || !enabled || typeof window === 'undefined') return;

    const finePointer = window.matchMedia('(pointer: fine)').matches;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!finePointer || reducedMotion) return;

    let activeEl: HTMLElement | null = null;
    let rafId = 0;
    let latestX = 0;
    let latestY = 0;
    let pendingTarget: EventTarget | null = null;

    const clearActive = () => {
      if (!activeEl) return;
      activeEl.removeAttribute('data-3d-active');
      activeEl.style.removeProperty('--rx');
      activeEl.style.removeProperty('--ry');
      activeEl.style.removeProperty('--mx');
      activeEl.style.removeProperty('--my');
      activeEl = null;
    };

    const flushFrame = () => {
      rafId = 0;
      const targetNode = pendingTarget instanceof HTMLElement ? pendingTarget : null;
      const card = targetNode?.closest<HTMLElement>(TILT_SELECTOR) ?? null;

      if (!card || card.getAttribute('data-dragging') === 'true') {
        clearActive();
        return;
      }

      if (activeEl && activeEl !== card) {
        clearActive();
      }

      const rect = card.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const relX = Math.max(0, Math.min(1, (latestX - rect.left) / rect.width));
      const relY = Math.max(0, Math.min(1, (latestY - rect.top) / rect.height));

      const ry = ((relX - 0.5) * 2 * MAX_TILT_DEG).toFixed(2);
      const rx = ((0.5 - relY) * 2 * MAX_TILT_DEG).toFixed(2);

      activeEl = card;
      card.setAttribute('data-3d-active', 'true');
      card.style.setProperty('--rx', `${rx}deg`);
      card.style.setProperty('--ry', `${ry}deg`);
      card.style.setProperty('--mx', `${Math.round(latestX - rect.left)}px`);
      card.style.setProperty('--my', `${Math.round(latestY - rect.top)}px`);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.buttons !== 0) {
        if (activeEl) clearActive();
        return;
      }
      latestX = e.clientX;
      latestY = e.clientY;
      pendingTarget = e.target;
      if (!rafId) {
        rafId = window.requestAnimationFrame(flushFrame);
      }
    };

    const onPointerDown = () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      clearActive();
    };

    const onPointerLeave = () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      clearActive();
    };

    container.addEventListener('pointermove', onPointerMove, { passive: true });
    container.addEventListener('pointerdown', onPointerDown, { passive: true });
    container.addEventListener('pointerleave', onPointerLeave, { passive: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      clearActive();
      container.removeEventListener('pointermove', onPointerMove);
      container.removeEventListener('pointerdown', onPointerDown);
      container.removeEventListener('pointerleave', onPointerLeave);
    };
  }, [containerRef, enabled]);
}
