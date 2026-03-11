import type { EventBus, PageName } from './types';

const VALID_PAGES: Set<PageName> = new Set([
  'login', 'avatar', 'confirm', 'tutorial', 'controller',
]);

export interface Router {
  navigate(page: PageName): void;
  current(): PageName;
  start(): void;
}

export function createRouter(bus: EventBus): Router {
  function getPageFromHash(): PageName {
    const hash = location.hash.replace('#', '');
    if (VALID_PAGES.has(hash as PageName)) return hash as PageName;
    return 'login';
  }

  function navigate(page: PageName): void {
    location.hash = page;
    bus.emit('router:navigate', page);
  }

  function current(): PageName {
    return getPageFromHash();
  }

  function start(): void {
    window.addEventListener('hashchange', () => {
      bus.emit('router:navigate', getPageFromHash());
    });
    // Emit initial page
    bus.emit('router:navigate', getPageFromHash());
  }

  return { navigate, current, start };
}
