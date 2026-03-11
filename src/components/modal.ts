interface ModalAction {
  label: string;
  className?: string;
  action: () => void;
}

export function showModal(title: string, actions: ModalAction[]): void {
  const container = document.getElementById('modal-container');
  if (!container) return;

  container.innerHTML = `
    <div class="modal-backdrop" id="modal-backdrop"></div>
    <div class="modal-content">
      <div class="modal-title">${escapeHtml(title)}</div>
      <div class="modal-actions" id="modal-actions"></div>
    </div>
  `;

  const actionsEl = document.getElementById('modal-actions')!;

  for (const act of actions) {
    const btn = document.createElement('button');
    btn.className = act.className || 'btn btn-secondary btn-block';
    btn.textContent = act.label;
    btn.addEventListener('click', () => {
      closeModal();
      act.action();
    });
    actionsEl.appendChild(btn);
  }

  // Close on backdrop click
  document.getElementById('modal-backdrop')!.addEventListener('click', closeModal);

  container.classList.add('active');
}

function closeModal(): void {
  const container = document.getElementById('modal-container');
  if (container) {
    container.classList.remove('active');
    container.innerHTML = '';
  }
}

function escapeHtml(str: string): string {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}
