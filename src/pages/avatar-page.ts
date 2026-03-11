import { MAX_SPRITES } from '../config';
import { createSpritePreview } from '../components/sprite-preview';
import type { EventBus } from '../types';
import type { Router } from '../router';
import type { SessionStore } from '../state/session-store';

export function renderAvatarPage(
  app: HTMLElement,
  _bus: EventBus,
  router: Router,
  store: SessionStore,
): void {
  const savedName = store.getDisplayName() || '';
  const savedSprite = store.getSpriteId();
  let selectedSprite = savedSprite ?? 0;

  app.innerHTML = `
    <div class="page avatar-page">
      <div class="avatar-header">
        <button class="back-btn" id="avatar-back">&larr;</button>
        <h2>아바타 선택</h2>
      </div>
      <div class="avatar-grid" id="avatar-grid"></div>
      <div class="avatar-name-edit">
        <input
          type="text"
          id="avatar-name"
          placeholder="이름 수정"
          maxlength="20"
          value="${escapeHtml(savedName)}"
          autocomplete="off"
        />
      </div>
      <button class="btn btn-primary btn-block" id="avatar-next" style="max-width:340px">
        다음
      </button>
    </div>
  `;

  const grid = document.getElementById('avatar-grid')!;
  const nameInput = document.getElementById('avatar-name') as HTMLInputElement;
  const nextBtn = document.getElementById('avatar-next') as HTMLButtonElement;
  const backBtn = document.getElementById('avatar-back')!;

  // Build sprite grid
  const cards: HTMLElement[] = [];
  for (let i = 0; i < MAX_SPRITES; i++) {
    const card = document.createElement('div');
    card.className = 'avatar-card';
    if (i === selectedSprite) card.classList.add('selected');
    card.appendChild(createSpritePreview(i, 48));
    card.addEventListener('click', () => selectSprite(i));
    grid.appendChild(card);
    cards.push(card);
  }

  function selectSprite(id: number): void {
    cards[selectedSprite]?.classList.remove('selected');
    selectedSprite = id;
    cards[selectedSprite]?.classList.add('selected');
  }

  backBtn.addEventListener('click', () => router.navigate('login'));

  nextBtn.addEventListener('click', () => {
    const name = nameInput.value.trim();
    if (name.length < 1 || name.length > 20) {
      nameInput.focus();
      return;
    }
    store.setDisplayName(name);
    store.setSpriteId(selectedSprite);
    router.navigate('confirm');
  });
}

function escapeHtml(str: string): string {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}
