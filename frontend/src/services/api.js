const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

const TOKEN_STORAGE_KEY = 'api_insight_token';

export function getStoredToken() {
  return localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setStoredToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  }
}

async function request(path, options = {}) {
  const token = getStoredToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers,
    });
  } catch {
    const networkErr = new Error(
      'Cannot reach backend server. Make sure the backend is running on port 5000.'
    );
    networkErr.status = 0;
    throw networkErr;
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const err = new Error(
      data?.error || `Request failed with status ${response.status}`
    );
    err.status = response.status;
    err.errorType = data?.errorType;
    err.durationMs = data?.durationMs;
    throw err;
  }

  return data;
}

export const authApi = {
  register(payload) {
    return request('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  login(payload) {
    return request('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  me() {
    return request('/auth/me');
  },
};

export const projectsApi = {
  list() {
    return request('/projects');
  },
  create(payload) {
    return request('/projects', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  update(id, payload) {
    return request(`/projects/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },
  remove(id) {
    return request(`/projects/${id}`, {
      method: 'DELETE',
    });
  },
};

function buildQuery(params = {}) {
  const qs = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && String(value).trim() !== '') {
      qs.set(key, String(value).trim());
    }
  }
  const str = qs.toString();
  return str ? `?${str}` : '';
}

export const testerApi = {
  execute(payload) {
    return request('/tester/execute', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
};

export const savedRequestsApi = {
  list(params = {}) {
    return request(`/saved-requests${buildQuery(params)}`);
  },
  create(payload) {
    return request('/saved-requests', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  update(id, payload) {
    return request(`/saved-requests/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },
  remove(id) {
    return request(`/saved-requests/${id}`, {
      method: 'DELETE',
    });
  },
  execute(id, payload = {}) {
    return request(`/saved-requests/${id}/execute`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
};

export const historyApi = {
  list(params = {}) {
    return request(`/history${buildQuery(params)}`);
  },
  remove(id) {
    return request(`/history/${id}`, {
      method: 'DELETE',
    });
  },
  clear(params = {}) {
    return request(`/history${buildQuery(params)}`, {
      method: 'DELETE',
    });
  },
};

export const endpointsApi = {
  list(params = {}) {
    return request(`/endpoints${buildQuery(params)}`);
  },
  create(payload) {
    return request('/endpoints', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  update(id, payload) {
    return request(`/endpoints/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },
  toggle(id) {
    return request(`/endpoints/${id}/toggle`, {
      method: 'PATCH',
    });
  },
  remove(id) {
    return request(`/endpoints/${id}`, {
      method: 'DELETE',
    });
  },
  checkNow(id) {
    return request(`/endpoints/${id}/check`, {
      method: 'POST',
    });
  },
};

export const monitoringApi = {
  logs(params = {}) {
    return request(`/monitoring/logs${buildQuery(params)}`);
  },
  status() {
    return request('/monitoring/status');
  },
};
