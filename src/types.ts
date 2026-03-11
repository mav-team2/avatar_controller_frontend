// ── API Types ────────────────────────────────────────────────────────

export interface JoinRequest {
  display_name: string;
  sprite_id: number;
}

export interface JoinResponse {
  session_id: string;
  ws_url: string;
  token: string;
}

export interface LeaveRequest {
  session_id: string;
}

export interface StatusResponse {
  status: string;
  player_count: number;
  game_server_healthy: boolean;
}

// ── Protobuf Payloads ────────────────────────────────────────────────

export interface PlayerStateData {
  sessionId: string;
  x: number;
  y: number;
  spriteId: number;
  displayName: string;
  state: number;
}

export interface WorldSnapshotData {
  tick: number;
  players: PlayerStateData[];
}

export interface DeltaUpdateData {
  tick: number;
  updated: PlayerStateData[];
  removed: string[];
}

export interface PongData {
  clientTs: number;
  serverTs: number;
}

export interface EventData {
  type: string;
  data: Uint8Array;
}

// ── Input ────────────────────────────────────────────────────────────

export interface JoystickData {
  dx: number; // [-1, 1]
  dy: number; // [-1, 1]
}

// ── Event Bus ────────────────────────────────────────────────────────

export type WsStatus = 'connected' | 'connecting' | 'disconnected';
export type PageName = 'login' | 'avatar' | 'confirm' | 'tutorial' | 'controller';

export interface EventMap {
  // WebSocket
  'ws:status': WsStatus;
  'ws:message': ArrayBuffer;
  // Proto decoded
  'proto:snapshot': WorldSnapshotData;
  'proto:delta': DeltaUpdateData;
  'proto:pong': PongData;
  'proto:event': EventData;
  // Input
  'input:joystick': JoystickData;
  'input:interact': void;
  // UI
  'ui:toast': string;
  'ui:latency': number;
  // Router
  'router:navigate': PageName;
}

export type EventHandler<K extends keyof EventMap> = (data: EventMap[K]) => void;

export interface EventBus {
  on<K extends keyof EventMap>(event: K, fn: EventHandler<K>): () => void;
  off<K extends keyof EventMap>(event: K, fn: EventHandler<K>): void;
  emit<K extends keyof EventMap>(event: K, data: EventMap[K]): void;
}

// ── Module Interfaces ────────────────────────────────────────────────

export interface ProtoHandler {
  decode(arrayBuffer: ArrayBuffer): void;
  encodePing(): { frame: Uint8Array; timestamp: number };
  encodeInput(seq: number, dx: number, dy: number): Uint8Array;
  encodeInteract(action: string, target: string): Uint8Array;
}

export interface WsClient {
  connect(token: string): void;
  disconnect(): void;
  send(frame: Uint8Array): void;
  isConnected(): boolean;
}

// ── Session ──────────────────────────────────────────────────────────

export interface SessionData {
  sessionId: string;
  displayName: string;
  spriteId: number;
  wsUrl: string;
  token: string;
}
