import type { Router } from '../router';

export function renderTutorialPage(app: HTMLElement, router: Router): void {
  app.innerHTML = `
    <div class="page tutorial-page">
      <div class="login-logo" style="font-size:24px">조작법 안내</div>
      <div class="tutorial-demos">
        <div class="tutorial-demo">
          <div class="tutorial-demo-icon">
            <div class="tutorial-joystick-anim">
              <div class="ring"></div>
              <div class="thumb"></div>
            </div>
          </div>
          <div class="tutorial-demo-label">드래그하여 이동</div>
        </div>
        <div class="tutorial-demo">
          <div class="tutorial-demo-icon">
            <div class="tutorial-interact-anim"></div>
          </div>
          <div class="tutorial-demo-label">탭하여 인사</div>
        </div>
      </div>
      <button class="btn btn-primary" id="tutorial-ok" style="min-width:200px">
        알겠습니다!
      </button>
    </div>
  `;

  document.getElementById('tutorial-ok')!.addEventListener('click', () => {
    try { localStorage.setItem('skku_tutorial_seen', 'true'); } catch { /* */ }
    router.navigate('controller');
  });
}
