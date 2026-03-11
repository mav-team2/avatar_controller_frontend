import { JOYSTICK_MAX_RADIUS } from '../config';
import type { EventBus } from '../types';

/**
 * Floating canvas virtual joystick.
 * Appears at touch point, disappears on release.
 * Emits normalized (dx, dy) in [-1, 1] via event bus.
 */
export function createJoystick(container: HTMLElement, bus: EventBus): { destroy: () => void } {
  const canvas = document.createElement('canvas');
  canvas.className = 'joystick-canvas';
  container.appendChild(canvas);

  const ctx = canvas.getContext('2d')!;
  let width = 0;
  let height = 0;

  // Joystick state
  let active = false;
  let touchId: number | null = null;
  let baseX = 0;
  let baseY = 0;
  let thumbX = 0;
  let thumbY = 0;
  let animFrame = 0;

  function resize(): void {
    const rect = container.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    width = rect.width;
    height = rect.height;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function draw(): void {
    ctx.clearRect(0, 0, width, height);

    if (!active) return;

    const radius = JOYSTICK_MAX_RADIUS;

    // Base ring
    ctx.beginPath();
    ctx.arc(baseX, baseY, radius, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(108, 92, 231, 0.3)';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = 'rgba(108, 92, 231, 0.06)';
    ctx.fill();

    // Thumb
    ctx.beginPath();
    ctx.arc(thumbX, thumbY, 20, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(108, 92, 231, 0.6)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(108, 92, 231, 0.8)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  function loop(): void {
    draw();
    animFrame = requestAnimationFrame(loop);
  }

  function getTouchPos(e: TouchEvent, id: number): { x: number; y: number } | null {
    for (let i = 0; i < e.touches.length; i++) {
      if (e.touches[i].identifier === id) {
        const rect = canvas.getBoundingClientRect();
        return {
          x: e.touches[i].clientX - rect.left,
          y: e.touches[i].clientY - rect.top,
        };
      }
    }
    return null;
  }

  function onTouchStart(e: TouchEvent): void {
    e.preventDefault();
    if (active) return; // already tracking a touch

    const touch = e.changedTouches[0];
    touchId = touch.identifier;
    const rect = canvas.getBoundingClientRect();
    baseX = touch.clientX - rect.left;
    baseY = touch.clientY - rect.top;
    thumbX = baseX;
    thumbY = baseY;
    active = true;

    bus.emit('input:joystick', { dx: 0, dy: 0 });
  }

  function onTouchMove(e: TouchEvent): void {
    e.preventDefault();
    if (!active || touchId === null) return;

    const pos = getTouchPos(e, touchId);
    if (!pos) return;

    const dx = pos.x - baseX;
    const dy = pos.y - baseY;
    const dist = Math.sqrt(dx * dx + dy * dy);
    const radius = JOYSTICK_MAX_RADIUS;

    if (dist > radius) {
      // Clamp to radius
      const angle = Math.atan2(dy, dx);
      thumbX = baseX + Math.cos(angle) * radius;
      thumbY = baseY + Math.sin(angle) * radius;
    } else {
      thumbX = pos.x;
      thumbY = pos.y;
    }

    // Normalized output
    const normDx = Math.max(-1, Math.min(1, (thumbX - baseX) / radius));
    const normDy = Math.max(-1, Math.min(1, (thumbY - baseY) / radius));
    bus.emit('input:joystick', { dx: normDx, dy: normDy });
  }

  function onTouchEnd(e: TouchEvent): void {
    e.preventDefault();
    if (touchId === null) return;

    for (let i = 0; i < e.changedTouches.length; i++) {
      if (e.changedTouches[i].identifier === touchId) {
        active = false;
        touchId = null;
        bus.emit('input:joystick', { dx: 0, dy: 0 });
        return;
      }
    }
  }

  // Mouse fallback for desktop testing
  let mouseDown = false;

  function onMouseDown(e: MouseEvent): void {
    if (active) return;
    mouseDown = true;
    const rect = canvas.getBoundingClientRect();
    baseX = e.clientX - rect.left;
    baseY = e.clientY - rect.top;
    thumbX = baseX;
    thumbY = baseY;
    active = true;
    bus.emit('input:joystick', { dx: 0, dy: 0 });
  }

  function onMouseMove(e: MouseEvent): void {
    if (!mouseDown || !active) return;
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;

    const dx = mx - baseX;
    const dy = my - baseY;
    const dist = Math.sqrt(dx * dx + dy * dy);
    const radius = JOYSTICK_MAX_RADIUS;

    if (dist > radius) {
      const angle = Math.atan2(dy, dx);
      thumbX = baseX + Math.cos(angle) * radius;
      thumbY = baseY + Math.sin(angle) * radius;
    } else {
      thumbX = mx;
      thumbY = my;
    }

    const normDx = Math.max(-1, Math.min(1, (thumbX - baseX) / radius));
    const normDy = Math.max(-1, Math.min(1, (thumbY - baseY) / radius));
    bus.emit('input:joystick', { dx: normDx, dy: normDy });
  }

  function onMouseUp(): void {
    if (!mouseDown) return;
    mouseDown = false;
    active = false;
    bus.emit('input:joystick', { dx: 0, dy: 0 });
  }

  // Init
  resize();
  window.addEventListener('resize', resize);
  canvas.addEventListener('touchstart', onTouchStart, { passive: false });
  canvas.addEventListener('touchmove', onTouchMove, { passive: false });
  canvas.addEventListener('touchend', onTouchEnd, { passive: false });
  canvas.addEventListener('touchcancel', onTouchEnd, { passive: false });
  canvas.addEventListener('mousedown', onMouseDown);
  window.addEventListener('mousemove', onMouseMove);
  window.addEventListener('mouseup', onMouseUp);
  animFrame = requestAnimationFrame(loop);

  function destroy(): void {
    cancelAnimationFrame(animFrame);
    window.removeEventListener('resize', resize);
    canvas.removeEventListener('touchstart', onTouchStart);
    canvas.removeEventListener('touchmove', onTouchMove);
    canvas.removeEventListener('touchend', onTouchEnd);
    canvas.removeEventListener('touchcancel', onTouchEnd);
    canvas.removeEventListener('mousedown', onMouseDown);
    window.removeEventListener('mousemove', onMouseMove);
    window.removeEventListener('mouseup', onMouseUp);
    if (canvas.parentNode) canvas.parentNode.removeChild(canvas);
  }

  return { destroy };
}
