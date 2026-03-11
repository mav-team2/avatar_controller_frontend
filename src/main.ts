import { createEventBus } from './event-bus';
import { createRouter } from './router';
import { createProtoHandler } from './net/proto-handler';
import { createWsClient } from './net/ws-client';
import { createInputSender } from './input/input-sender';
import { sessionStore } from './state/session-store';
import { renderLoginPage } from './pages/login-page';
import { renderAvatarPage } from './pages/avatar-page';
import { renderConfirmPage } from './pages/confirm-page';
import { renderTutorialPage } from './pages/tutorial-page';
import { renderControllerPage } from './pages/controller-page';
import { initToast } from './components/toast';
import type { PageName, WsClient, ProtoHandler } from './types';

async function boot(): Promise<void> {
  const bus = createEventBus();
  const router = createRouter(bus);

  // Proto + WS (lazy-initialized when entering controller)
  let proto: ProtoHandler | null = null;
  let ws: WsClient | null = null;

  async function ensureNetwork(): Promise<{ proto: ProtoHandler; ws: WsClient }> {
    if (!proto) {
      proto = await createProtoHandler(bus);
    }
    if (!ws) {
      ws = createWsClient(bus, proto, sessionStore, router);
      createInputSender(bus, ws, proto);
    }
    return { proto, ws };
  }

  // Toast system
  initToast(bus);

  // Page mount
  const app = document.getElementById('app')!;

  const pageMounters: Record<PageName, () => void> = {
    login: () => renderLoginPage(app, bus, router, sessionStore),
    avatar: () => renderAvatarPage(app, bus, router, sessionStore),
    confirm: () => renderConfirmPage(app, bus, router, sessionStore),
    tutorial: () => renderTutorialPage(app, router),
    controller: () => {
      ensureNetwork().then(({ ws: wsClient }) => {
        const session = sessionStore.get();
        if (!session) {
          router.navigate('login');
          return;
        }
        renderControllerPage(app, bus, router, sessionStore, wsClient);
        wsClient.connect(session.token);
      });
    },
  };

  bus.on('router:navigate', (page: PageName) => {
    // Guard: controller requires session
    if (page === 'controller' && !sessionStore.get()) {
      router.navigate('login');
      return;
    }
    const mounter = pageMounters[page];
    if (mounter) mounter();
  });

  // Start router (emits initial page)
  router.start();
}

boot().catch((err) => console.error('[Boot] Failed:', err));
