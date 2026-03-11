// Controller frontend configuration

// API endpoints
export const API_BASE = '/api';
export const API_JOIN = `${API_BASE}/join`;
export const API_LEAVE = `${API_BASE}/leave`;
export const API_STATUS = `${API_BASE}/status`;

// WebSocket
export const WS_URL: string =
  `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws/game`;
export const RECONNECT_BASE_MS = 1000;
export const RECONNECT_MAX_MS = 30000;
export const PING_INTERVAL_MS = 5000;
export const API_TIMEOUT_MS = 5000;

// Proto message type bytes (matches game_engine protocol.hpp)
export const MSG = {
  // Client → Server
  INPUT: 0x01,
  INTERACT: 0x02,
  PING: 0x03,
  // Server → Client
  SNAPSHOT: 0x80,
  DELTA: 0x81,
  PONG: 0x82,
  EVENT: 0x83,
} as const;

// Input
export const INPUT_SEND_INTERVAL_MS = 66; // ~15 Hz
export const JOYSTICK_MAX_RADIUS = 50;

// Sprites
export const MAX_SPRITES = 10;
export const SPRITE_COLORS = [
  '#a29bfe', '#fd79a8', '#00cec9', '#fdcb6e', '#ff7675',
  '#6c5ce7', '#e17055', '#74b9ff', '#55efc4', '#fab1a0',
];

// Logging prefixes
export const LOG = {
  WS: '[WS]',
  PROTO: '[Proto]',
  INPUT: '[Input]',
  API: '[API]',
} as const;
