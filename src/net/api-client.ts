import { API_JOIN, API_LEAVE, API_STATUS, API_TIMEOUT_MS, LOG } from '../config';
import type { JoinRequest, JoinResponse, StatusResponse } from '../types';

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), API_TIMEOUT_MS);
  try {
    const res = await fetch(url, { ...options, signal: controller.signal });
    if (!res.ok) {
      const text = await res.text().catch(() => '');
      throw new Error(`HTTP ${res.status}: ${text}`);
    }
    return await res.json() as T;
  } finally {
    clearTimeout(timer);
  }
}

export async function apiJoin(displayName: string, spriteId: number): Promise<JoinResponse> {
  console.log(LOG.API, 'Joining:', displayName, spriteId);
  const body: JoinRequest = { display_name: displayName, sprite_id: spriteId };
  return request<JoinResponse>(API_JOIN, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

export async function apiLeave(sessionId: string): Promise<void> {
  console.log(LOG.API, 'Leaving:', sessionId);
  await request(API_LEAVE, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ session_id: sessionId }),
  });
}

export async function apiStatus(): Promise<StatusResponse> {
  return request<StatusResponse>(API_STATUS);
}
