import type { EventBus } from '../types';

export function initToast(bus: EventBus): void {
  const container = document.getElementById('toast-container');
  if (!container) return;

  bus.on('ui:toast', (message: string) => {
    showToast(container, message);
  });
}

function showToast(container: HTMLElement, message: string, durationMs: number = 3000): void {
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = message;
  container.appendChild(el);

  setTimeout(() => {
    if (el.parentNode) el.parentNode.removeChild(el);
  }, durationMs);
}
