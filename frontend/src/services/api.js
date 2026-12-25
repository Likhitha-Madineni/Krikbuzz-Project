import axios from 'axios';
import { getToken } from './session';

const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

const api = axios.create({
  baseURL: API_BASE,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

let onUnauthorized = null;

export function setUnauthorizedHandler(handler) {
  onUnauthorized = handler;
}

api.interceptors.response.use(undefined, (error) => {
  const { config, response } = error;
  const isCredentialCheck = /\/api\/auth\/(login|signup)$/.test(config?.url || '');
  const token = getToken();
  // Ignore late 401s that belong to a token which has already been replaced or cleared
  const sentCurrentToken = token && config?.headers?.Authorization === `Bearer ${token}`;
  if (response?.status === 401 && !isCredentialCheck && sentCurrentToken) {
    onUnauthorized?.();
  }
  return Promise.reject(error);
});

export const authApi = {
  signup: (payload) => api.post('/api/auth/signup', payload).then((r) => r.data),
  login: (payload) => api.post('/api/auth/login', payload).then((r) => r.data),
  me: () => api.get('/api/auth/me').then((r) => r.data),
};

export const matchApi = {
  health: () => api.get('/api/health').then((r) => r.data),
  list: () => api.get('/api/matches').then((r) => r.data),
  get: (id) => api.get(`/api/matches/${id}`).then((r) => r.data),
  ballsSince: (id, since = 0) => api.get(`/api/matches/${id}/balls?since=${since}`).then((r) => r.data),
  summaries: (id) => api.get(`/api/matches/${id}/summaries`).then((r) => r.data),
  leaderboard: (id) => api.get(`/api/matches/${id}/leaderboard`).then((r) => r.data),
  myPredictions: (id) => api.get(`/api/matches/${id}/predictions/mine`).then((r) => r.data),
  predict: (id, payload) => api.post(`/api/matches/${id}/predictions`, payload).then((r) => r.data),
  chatList: (id, limit = 50) => api.get(`/api/matches/${id}/chat?limit=${limit}`).then((r) => r.data),
  sendChat: (id, text) => api.post(`/api/matches/${id}/chat`, { text }).then((r) => r.data),
  ask: (id, question, history = []) => api.post(`/api/matches/${id}/ask`, { question, history }).then((r) => r.data),
  simulate: (id, payload = { action: 'step' }) => api.post(`/api/matches/${id}/simulate`, payload).then((r) => r.data),
};

export default api;
