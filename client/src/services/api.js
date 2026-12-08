const configuredApiUrl = (import.meta.env.VITE_API_URL || '').trim().replace(/\/$/, '');
const API_BASE = `${configuredApiUrl}/api`;

async function request(endpoint, options = {}) {
  const token = localStorage.getItem('mediq_token');
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const response = await fetch(`${API_BASE}${endpoint}`, { ...options, headers });
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || `Permintaan gagal dengan status ${response.status}`);
  }
  return data;
}

const post = (endpoint, body) =>
  request(endpoint, { method: 'POST', ...(body !== undefined ? { body: JSON.stringify(body) } : {}) });

export const api = {
  auth: {
    login: (credentials) => post('/auth/login', credentials),
    googleLogin: (accessToken) => post('/auth/google', { accessToken }),
    me: () => request('/auth/me'),
  },
  ai: {
    triage: (payload) => post('/ai/triage', payload),
  },
  queues: {
    getToday: (params = {}) => {
      const clean = Object.fromEntries(Object.entries(params).filter(([, v]) => v));
      const query = new URLSearchParams(clean).toString();
      return request(`/queues${query ? `?${query}` : ''}`);
    },
    checkIn: (bookingCode) => post('/queues/check-in', { bookingCode }),
    walkIn: (payload) => post('/queues/walk-in', payload),
    call: (queueId) => post(`/queues/${queueId}/call`),
    recall: (queueId) => post(`/queues/${queueId}/recall`),
    start: (queueId) => post(`/queues/${queueId}/start`),
    finish: (queueId, diagnosisNotes) => post(`/queues/${queueId}/finish`, { diagnosisNotes }),
    skip: (queueId) => post(`/queues/${queueId}/skip`),
    getTvDisplay: () => request('/queues/display'),
    track: (code) => request(`/queues/track/${code}`),
  },
  patients: {
    book: (data) => post('/patients/book', data),
    getTicket: (bookingCode) => request(`/patients/ticket/${bookingCode}`),
    getHistory: (nik) => request(`/patients/history/${nik}`),
    getHistoryById: (id) => request(`/patients/details/${id}`),
    search: (query) => request(`/patients/search?q=${encodeURIComponent(query)}`),
  },
  doctors: {
    getQueues: () => request('/doctors/queues'),
    getSchedule: () => request('/doctors/schedule'),
    updateSchedule: (data) => request('/doctors/schedule', { method: 'PUT', body: JSON.stringify(data) }),
  },
  clinic: {
    getPolyclinics: () => request('/clinic/polyclinics'),
    getOverview: () => request('/clinic/overview'),
  },
};
