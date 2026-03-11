import { apiStatus } from '../net/api-client';
import type { EventBus } from '../types';
import type { Router } from '../router';
import type { SessionStore } from '../state/session-store';

export function renderLoginPage(
  app: HTMLElement,
  bus: EventBus,
  router: Router,
  store: SessionStore,
): void {
  const savedName = store.getDisplayName() || '';
  const hasPrevSession = store.get() !== null;

  app.innerHTML = `
    <div class="page login-page">
      <div class="login-logo">SKKU Game</div>
      <div class="login-status">
        <span class="dot" id="status-dot"></span>
        <span id="status-text">서버 확인 중...</span>
      </div>
      <div class="login-card">
        <input
          type="text"
          id="name-input"
          placeholder="이름을 입력하세요 (1~20자)"
          maxlength="20"
          value="${escapeHtml(savedName)}"
          autocomplete="off"
        />
        <button class="btn btn-primary btn-block" id="join-btn" disabled>
          게임 참여
        </button>
        ${hasPrevSession ? `
          <div class="login-resume">
            이전 세션이 있습니다.
            <button id="resume-btn">다시 접속</button>
          </div>
        ` : ''}
      </div>
    </div>
  `;

  const nameInput = document.getElementById('name-input') as HTMLInputElement;
  const joinBtn = document.getElementById('join-btn') as HTMLButtonElement;
  const statusDot = document.getElementById('status-dot')!;
  const statusText = document.getElementById('status-text')!;
  const resumeBtn = document.getElementById('resume-btn') as HTMLButtonElement | null;

  let serverOnline = false;

  function updateJoinEnabled(): void {
    const name = nameInput.value.trim();
    joinBtn.disabled = !serverOnline || name.length < 1 || name.length > 20;
  }

  nameInput.addEventListener('input', updateJoinEnabled);

  joinBtn.addEventListener('click', () => {
    const name = nameInput.value.trim();
    if (name.length < 1 || name.length > 20) return;
    store.setDisplayName(name);
    router.navigate('avatar');
  });

  // Enter key submits
  nameInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !joinBtn.disabled) {
      joinBtn.click();
    }
  });

  // Resume previous session
  if (resumeBtn) {
    resumeBtn.addEventListener('click', () => {
      const prev = store.get();
      if (prev) {
        store.setDisplayName(prev.displayName);
        store.setSpriteId(prev.spriteId);
        // Go directly to confirm to re-join with fresh token
        router.navigate('confirm');
      }
    });
  }

  // Check server status
  checkStatus();
  const statusInterval = setInterval(checkStatus, 10000);

  // Cleanup on page change
  const unsub = bus.on('router:navigate', () => {
    clearInterval(statusInterval);
    unsub();
  });

  async function checkStatus(): Promise<void> {
    try {
      const status = await apiStatus();
      serverOnline = status.game_server_healthy;
      statusDot.className = `dot ${serverOnline ? 'online' : 'offline'}`;
      if (serverOnline) {
        statusText.textContent = `온라인 · ${status.player_count}명 접속 중`;
      } else {
        statusText.textContent = '서버 오프라인';
      }
    } catch {
      serverOnline = false;
      statusDot.className = 'dot offline';
      statusText.textContent = '서버 연결 실패';
    }
    updateJoinEnabled();
  }

  // Auto-focus name input
  nameInput.focus();
}

function escapeHtml(str: string): string {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}
