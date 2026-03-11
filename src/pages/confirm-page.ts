import { apiJoin } from '../net/api-client';
import { createSpritePreview } from '../components/sprite-preview';
import type { EventBus } from '../types';
import type { Router } from '../router';
import type { SessionStore } from '../state/session-store';

export function renderConfirmPage(
  app: HTMLElement,
  bus: EventBus,
  router: Router,
  store: SessionStore,
): void {
  const displayName = store.getDisplayName() || '???';
  const spriteId = store.getSpriteId() ?? 0;

  app.innerHTML = `
    <div class="page confirm-page">
      <div class="confirm-card">
        <div class="confirm-avatar-preview" id="confirm-preview"></div>
        <div class="confirm-name">${escapeHtml(displayName)}</div>
      </div>
      <div class="confirm-actions">
        <button class="btn btn-primary btn-block" id="confirm-join">
          게임 입장
        </button>
        <button class="btn btn-secondary btn-block" id="confirm-back">
          아바타 변경
        </button>
      </div>
      <div class="confirm-error" id="confirm-error"></div>
    </div>
  `;

  const preview = document.getElementById('confirm-preview')!;
  preview.appendChild(createSpritePreview(spriteId, 100));

  const joinBtn = document.getElementById('confirm-join') as HTMLButtonElement;
  const backBtn = document.getElementById('confirm-back') as HTMLButtonElement;
  const errorEl = document.getElementById('confirm-error')!;

  backBtn.addEventListener('click', () => router.navigate('avatar'));

  joinBtn.addEventListener('click', async () => {
    joinBtn.disabled = true;
    joinBtn.innerHTML = '<div class="spinner"></div>';
    errorEl.textContent = '';

    try {
      const resp = await apiJoin(displayName, spriteId);
      store.save({
        sessionId: resp.session_id,
        displayName,
        spriteId,
        wsUrl: resp.ws_url,
        token: resp.token,
      });

      // Check if tutorial has been seen
      const tutorialSeen = localStorage.getItem('skku_tutorial_seen') === 'true';
      router.navigate(tutorialSeen ? 'controller' : 'tutorial');
    } catch (err) {
      const msg = err instanceof Error ? err.message : '알 수 없는 오류';
      if (msg.includes('503')) {
        errorEl.textContent = '서버가 가득 찼습니다. 잠시 후 다시 시도해주세요.';
      } else {
        errorEl.textContent = `접속 실패: ${msg}`;
      }
      joinBtn.disabled = false;
      joinBtn.textContent = '게임 입장';
      bus.emit('ui:toast', '접속에 실패했습니다');
    }
  });
}

function escapeHtml(str: string): string {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}
