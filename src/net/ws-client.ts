import {
  WS_URL, RECONNECT_BASE_MS, RECONNECT_MAX_MS, PING_INTERVAL_MS, LOG,
} from '../config';
import { apiJoin } from './api-client';
import type { EventBus, ProtoHandler, WsClient, WsStatus } from '../types';
import type { SessionStore } from '../state/session-store';
import type { Router } from '../router';

export function createWsClient(
  bus: EventBus,
  protoHandler: ProtoHandler,
  sessionStore: SessionStore,
  router: Router,
): WsClient {
  let ws: WebSocket | null = null;
  let reconnectDelay: number = RECONNECT_BASE_MS;
  let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  let pingTimer: ReturnType<typeof setInterval> | null = null;
  let intentionalClose = false;

  function setStatus(status: WsStatus): void {
    bus.emit('ws:status', status);
  }

  function connect(token: string): void {
    if (ws && (ws.readyState === WebSocket.CONNECTING || ws.readyState === WebSocket.OPEN)) {
      return;
    }

    intentionalClose = false;
    setStatus('connecting');
    const baseUrl = normalizeWsUrl(sessionStore.get()?.wsUrl || WS_URL);
    const url = new URL(baseUrl);
    url.searchParams.set('token', token);

    try {
      console.log(LOG.WS, 'Connecting to', baseUrl);
      ws = new WebSocket(url);
    } catch (err) {
      console.error(LOG.WS, 'WebSocket creation failed:', err);
      scheduleReconnect();
      return;
    }

    ws.binaryType = 'arraybuffer';

    ws.onopen = (): void => {
      console.log(LOG.WS, 'Connected');
      setStatus('connected');
      reconnectDelay = RECONNECT_BASE_MS;
      startPing();
    };

    ws.onmessage = (event: MessageEvent): void => {
      if (event.data instanceof ArrayBuffer) {
        bus.emit('ws:message', event.data);
      }
    };

    ws.onclose = (event: CloseEvent): void => {
      console.log(LOG.WS, `Closed (code=${event.code})`);
      cleanup();
      setStatus('disconnected');

      if (event.code === 4001 || event.code === 1008) {
        // Bad token / auth error → back to login
        sessionStore.clear();
        router.navigate('login');
        bus.emit('ui:toast', '세션이 만료되었습니다');
        return;
      }

      if (!intentionalClose) {
        scheduleReconnect();
      }
    };

    ws.onerror = (err: Event): void => {
      console.error(LOG.WS, 'Error:', err);
    };
  }

  async function scheduleReconnect(): Promise<void> {
    if (reconnectTimer) return;

    const jitter = Math.random() * 0.3 * reconnectDelay;
    const delay = Math.min(reconnectDelay + jitter, RECONNECT_MAX_MS);
    console.log(LOG.WS, `Reconnecting in ${Math.round(delay)}ms...`);

    reconnectTimer = setTimeout(async () => {
      reconnectTimer = null;
      reconnectDelay = Math.min(reconnectDelay * 2, RECONNECT_MAX_MS);

      // Token is one-time use → must re-join to get a fresh token
      const session = sessionStore.get();
      if (!session) {
        router.navigate('login');
        return;
      }

      try {
        const resp = await apiJoin(session.displayName, session.spriteId);
        sessionStore.save({
          ...session,
          sessionId: resp.session_id,
          token: resp.token,
          wsUrl: resp.ws_url,
        });
        connect(resp.token);
      } catch (err) {
        console.error(LOG.WS, 'Re-join failed:', err);
        bus.emit('ui:toast', '재접속 실패, 다시 시도 중...');
        scheduleReconnect();
      }
    }, delay);
  }

  function startPing(): void {
    stopPing();
    pingTimer = setInterval(() => {
      if (ws && ws.readyState === WebSocket.OPEN) {
        const { frame, timestamp } = protoHandler.encodePing();
        ws.send(frame);
        // Track sent ping timestamp for latency calc
        bus.on('proto:pong', function onPong(_pong) {
          bus.off('proto:pong', onPong);
          const rtt = Date.now() - timestamp;
          bus.emit('ui:latency', rtt);
        });
      }
    }, PING_INTERVAL_MS);
  }

  function stopPing(): void {
    if (pingTimer) {
      clearInterval(pingTimer);
      pingTimer = null;
    }
  }

  function cleanup(): void {
    stopPing();
    ws = null;
  }

  function disconnect(): void {
    intentionalClose = true;
    if (reconnectTimer) {
      clearTimeout(reconnectTimer);
      reconnectTimer = null;
    }
    if (ws) ws.close();
    cleanup();
  }

  function send(frame: Uint8Array): void {
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(frame);
    }
  }

  function isConnected(): boolean {
    return ws !== null && ws.readyState === WebSocket.OPEN;
  }

  return { connect, disconnect, send, isConnected };
}

function normalizeWsUrl(rawUrl: string): string {
  const fallback = new URL(WS_URL);

  try {
    const url = new URL(rawUrl, fallback);
    if (url.protocol !== 'ws:' && url.protocol !== 'wss:') {
      return fallback.toString();
    }
    if ((url.protocol === 'ws:' || url.protocol === 'wss:') && (url.pathname === '' || url.pathname === '/')) {
      url.pathname = fallback.pathname;
    }

    if (url.host !== fallback.host) {
      return fallback.toString();
    }

    return url.toString();
  } catch {
    return fallback.toString();
  }
}
