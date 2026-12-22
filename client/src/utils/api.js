const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000';

export const session = {
  isActive: () => Boolean(localStorage.getItem('token')),
  start: (token) => localStorage.setItem('token', token),
  end: () => localStorage.removeItem('token')
};

async function send(path, options = {}) {
  const token = localStorage.getItem('token');
  const headers = { 
    'Content-Type': 'application/json', 
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}) 
  };

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });
  
  if (!response.ok) {
    if (response.status === 401 && token) {
      session.end();
      window.dispatchEvent(new Event('session-expired'));
    }
    const message = await response.text();
    let err = message;
    try { err = JSON.parse(message).error || message; } catch (e) {}
    throw new Error(err || `Request failed with ${response.status}`);
  }
  
  return response;
}

async function request(path, options) {
  const response = await send(path, options);
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) return response.json();
  return response.text();
}

// A plain link can't send the sign-in token, so fetch the file and save it.
async function download(path, filename) {
  const url = URL.createObjectURL(await (await send(path)).blob());
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function buildQuery(params) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') return;
    if (Array.isArray(value)) {
      if (value.length) query.set(key, value.join(','));
    } else {
      query.set(key, value);
    }
  });
  const qs = query.toString();
  return qs ? `?${qs}` : '';
}

export const api = {
  login: (email, password) => request('/api/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
  signup: (email, password) => request('/api/auth/signup', { method: 'POST', body: JSON.stringify({ email, password }) }),
  meta: () => request('/api/meta'),
  stats: (params = {}) => request(`/api/stats${buildQuery(params)}`),
  questions: (params = {}) => request(`/api/questions${buildQuery(params)}`),
  getQuestion: (id) => request(`/api/questions/${id}`),
  updateProgress: (id, patch) => request(`/api/progress/${id}`, { method: 'PUT', body: JSON.stringify(patch) }),
  bulkProgress: (ids, patch) => request('/api/progress/bulk', { method: 'POST', body: JSON.stringify({ ids, patch }) }),
  resetProgress: () => request('/api/progress/reset', { method: 'POST' }),
  importProgress: (backup) => request('/api/import/progress', { method: 'POST', body: JSON.stringify(backup) }),
  activity: () => request('/api/activity'),
  downloadCsv: (params = {}) => download(`/api/export/progress.csv${buildQuery(params)}`, 'dsa-progress-export.csv'),
  downloadBackup: () => download('/api/export/progress.json', 'dsa-progress-backup.json')
};
