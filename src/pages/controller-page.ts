import { createJoystick } from '../input/joystick';
import { createConnectionBadge } from '../components/connection-badge';
import { createLatencyBadge } from '../components/latency-badge';
import { createSpritePreview } from '../components/sprite-preview';
import { showModal } from '../components/modal';
import { apiLeave } from '../net/api-client';
import type { EventBus, WsClient } from '../types';
import type { Router } from '../router';
import type { SessionStore } from '../state/session-store';

export function renderControllerPage(
  app: HTMLElement,
  bus: EventBus,
  router: Router,
  store: SessionStore,
  ws: WsClient,
): void {
  const session = store.get();
  const displayName = session?.displayName || store.getDisplayName() || '???';
  const spriteId = session?.spriteId ?? store.getSpriteId() ?? 0;

  app.innerHTML = `
    <div class="page controller-page">
      <div class="controller-topbar">
        <div class="controller-player-info">
          <div class="mini-avatar" id="ctrl-avatar"></div>
          <span class="player-name">${escapeHtml(displayName)}</span>
        </div>
        <div id="ctrl-conn"></div>
        <div id="ctrl-latency"></div>
        <button class="controller-menu-btn" id="ctrl-menu">&#9776;</button>
      </div>
      <div class="controller-zones">
        <div class="controller-zone-left" id="joystick-zone"></div>
        <div class="controller-zone-right">
          <button class="interact-btn" id="interact-btn">인사</button>
        </div>
      </div>
    </div>
  `;

  // Mini avatar
  const avatarEl = document.getElementById('ctrl-avatar')!;
  avatarEl.appendChild(createSpritePreview(spriteId, 28));

  // Connection + latency badges
  const unsubConn = createConnectionBadge(document.getElementById('ctrl-conn')!, bus);
  const unsubLatency = createLatencyBadge(document.getElementById('ctrl-latency')!, bus);

  // Joystick
  const joystickZone = document.getElementById('joystick-zone')!;
  const joystick = createJoystick(joystickZone, bus);

  // Interact button
  const interactBtn = document.getElementById('interact-btn') as HTMLButtonElement;
  let interactCooldown = false;

  interactBtn.addEventListener('click', () => {
    if (interactCooldown) return;
    interactCooldown = true;
    interactBtn.classList.add('cooldown');

    // Send interact via proto
    bus.emit('input:interact', undefined as never);

    setTimeout(() => {
      interactCooldown = false;
      interactBtn.classList.remove('cooldown');
    }, 1000);
  });

  // Menu button
  document.getElementById('ctrl-menu')!.addEventListener('click', () => {
    showModal('메뉴', [
      {
        label: '게임 나가기',
        className: 'btn btn-danger btn-block',
        action: async () => {
          ws.disconnect();
          const sid = store.get()?.sessionId;
          if (sid) {
            try { await apiLeave(sid); } catch { /* best effort */ }
          }
          store.clear();
          router.navigate('login');
        },
      },
      {
        label: '닫기',
        className: 'btn btn-secondary btn-block',
        action: () => { /* modal auto-closes */ },
      },
    ]);
  });

  // Cleanup on page change
  const unsubNav = bus.on('router:navigate', () => {
    joystick.destroy();
    unsubConn();
    unsubLatency();
    unsubNav();
  });
}

function escapeHtml(str: string): string {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}
