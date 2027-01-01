// Thin API client for the Niyam FastAPI backend. Only the API is used (never Supabase directly).

export const API_BASE = (import.meta.env.VITE_API_BASE || '').replace(/\/+$/, '');

export class ApiError extends Error {
  constructor(message, status = 0, code = 'error') {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }

  get isNetwork() {
    return this.code === 'network' || this.code === 'timeout';
  }
}

function extractDetail(data, status) {
  if (!data) return `Request failed (${status})`;
  if (typeof data.detail === 'string') return data.detail;
  if (Array.isArray(data.detail)) {
    const first = data.detail[0];
    return first?.msg ? String(first.msg) : `Invalid input (${status})`;
  }
  if (data.error?.message) return data.error.message;
  return `Request failed (${status})`;
}

async function request(path, { method = 'GET', token, body, timeout = 15000 } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;

  try {
    const res = await fetch(`${API_BASE}/api/v1${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
    const text = await res.text();
    let data = null;
    if (text) {
      try {
        data = JSON.parse(text);
      } catch {
        data = null;
      }
    }
    if (!res.ok) {
      throw new ApiError(extractDetail(data, res.status), res.status, data?.error?.code || 'http');
    }
    return data;
  } catch (err) {
    if (err instanceof ApiError) throw err;
    if (err?.name === 'AbortError') throw new ApiError('Request timed out', 0, 'timeout');
    throw new ApiError(err?.message || 'Network error', 0, 'network');
  } finally {
    clearTimeout(timer);
  }
}

export const api = {
  // Users
  createUser: (payload) => request('/users', { method: 'POST', body: payload }),
  getMe: (token) => request('/users/me', { token }),
  updateMe: (token, payload) => request('/users/me', { method: 'PATCH', token, body: payload }),
  deleteMe: (token) => request('/users/me', { method: 'DELETE', token }),
  savePushSubscription: (token, subscription) =>
    request('/users/me/push-subscription', { method: 'PUT', token, body: subscription }),

  // Recaps
  getTodayRecap: (token) => request('/recaps/today', { token }),
  listRecaps: (token, limit = 10) => request(`/recaps?limit=${limit}`, { token }),
  getRecapByDate: (token, date) => request(`/recaps/${encodeURIComponent(date)}`, { token }),
  postRecapEvent: (token, recapId, event) =>
    request(`/recaps/${encodeURIComponent(recapId)}/events`, {
      method: 'POST',
      token,
      body: { event },
      timeout: 8000,
    }),

  // Cards
  getImportantCards: (token) => request('/cards/important', { token }),
  getCard: (token, cardId) => request(`/cards/${encodeURIComponent(cardId)}`, { token }),
  reportCard: (token, cardId, reason) =>
    request(`/cards/${encodeURIComponent(cardId)}/report`, {
      method: 'POST',
      token,
      body: { reason },
    }),
};
