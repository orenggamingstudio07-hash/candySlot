const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api';

const TOKEN_KEY = 'sugar_rush_player_token';

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

async function request(path, options = {}) {
  const token = getToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.message || `Request failed (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return data;
}

export const api = {
  getConfig: () => request('/game/config'),
  getLeaderboard: () => request('/game/leaderboard'),
  login: (payload) =>
    request('/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  register: (payload) =>
    request('/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  me: () => request('/auth/me'),
  spin: (payload) =>
    request('/game/spin', { method: 'POST', body: JSON.stringify(payload) }),
  claimDailyBonus: () => request('/game/daily-bonus', { method: 'POST' }),
  pickBonusBox: (boxIndex) =>
    request('/game/bonus-pick', {
      method: 'POST',
      body: JSON.stringify({ boxIndex }),
    }),
  getHistory: () => request('/game/history'),
  getTransactions: () => request('/game/transactions'),
};
