import { BACKEND_CONFIG } from '../config';

/**
 * HTTP client interfacing directly with CineVenue Core backend
 */
export async function callCoreApi(endpoint: string, options: RequestInit = {}): Promise<any> {
  const url = `${BACKEND_CONFIG.coreApiBase}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {})
  };

  const response = await fetch(url, { ...options, headers });
  const data = await response.json().catch(() => ({}));
  return { status: response.status, ok: response.ok, data };
}
