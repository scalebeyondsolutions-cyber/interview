async function request(path, options = {}) {
  const res = await fetch(path, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }

  if (!res.ok) {
    const err = new Error(data?.error || `Request failed with status ${res.status}`);
    err.status = res.status;
    err.code = data?.code;
    err.data = data;
    throw err;
  }

  return data;
}

export const api = {
  health: () => request('/api/health', { method: 'GET' }),

  me: () => request('/api/auth/me', { method: 'GET' }),
  login: (payload) =>
    request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  register: (payload) =>
    request('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  logout: () => request('/api/auth/logout', { method: 'POST' }),

  listInterviews: ({ status = 'all', search = '' } = {}) => {
    const params = new URLSearchParams();
    if (status && status !== 'all') params.set('status', status);
    if (search.trim()) params.set('search', search.trim());
    const qs = params.toString();
    return request(`/api/interviews${qs ? `?${qs}` : ''}`, { method: 'GET' });
  },
  createInterview: (payload) =>
    request('/api/interviews', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateInterview: (id, payload) =>
    request(`/api/interviews/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  deleteInterview: (id) =>
    request(`/api/interviews/${id}`, {
      method: 'DELETE',
    }),
};
