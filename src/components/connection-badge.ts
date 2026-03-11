import type { EventBus, WsStatus } from '../types';

export function createConnectionBadge(container: HTMLElement, bus: EventBus): () => void {
  const badge = document.createElement('div');
  badge.className = 'connection-badge disconnected';
  badge.innerHTML = '<span class="dot"></span><span class="label">연결 끊김</span>';
  container.appendChild(badge);

  const labelMap: Record<WsStatus, string> = {
    connected: '연결됨',
    connecting: '연결 중',
    disconnected: '연결 끊김',
  };

  const unsub = bus.on('ws:status', (status: WsStatus) => {
    badge.className = `connection-badge ${status}`;
    badge.querySelector('.label')!.textContent = labelMap[status];
  });

  return unsub;
}
