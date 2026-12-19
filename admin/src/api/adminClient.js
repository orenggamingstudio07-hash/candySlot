const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api';
const TOKEN_KEY = 'sugar_rush_admin_token';

export function getAdminToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setAdminToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

async function request(path, options = {}) {
  const token = getAdminToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || `HTTP ${res.status}`);
  }
  return data;
}

export const adminApi = {
  login: (payload) =>
    request('/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  me: () => request('/auth/me'),
  dashboard: () => request('/admin/dashboard'),
  players: () => request('/admin/players'),
  adjustBalance: (id, payload) =>
    request(`/admin/players/${id}/balance`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  togglePlayerStatus: (id, active) =>
    request(`/admin/players/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ active }),
    }),
  grantFreeSpins: (id, freeSpins) =>
    request(`/admin/players/${id}/free-spins`, {
      method: 'POST',
      body: JSON.stringify({ freeSpins }),
    }),
  symbols: () => request('/admin/symbols'),
  updateSymbol: (id, payload) =>
    request(`/admin/symbols/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  getConfig: () => request('/admin/config'),
  updateConfig: (payload) =>
    request('/admin/config', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  spins: () => request('/admin/spins'),
  transactions: () => request('/admin/transactions'),
  auditLogs: () => request('/admin/audit-logs'),
};
