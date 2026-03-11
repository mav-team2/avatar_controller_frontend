import type { EventBus } from '../types';

export function createLatencyBadge(container: HTMLElement, bus: EventBus): () => void {
  const badge = document.createElement('div');
  badge.className = 'latency-badge';
  badge.textContent = '-- ms';
  container.appendChild(badge);

  const unsub = bus.on('ui:latency', (rtt: number) => {
    badge.textContent = `${rtt} ms`;
  });

  return unsub;
}
