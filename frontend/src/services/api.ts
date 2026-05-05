/**
 * services/api.ts — Axios instance with auth interceptors
 *
 * All API calls in the app go through this instance so that:
 *   1. The base URL is always /api (proxied to localhost:5000 in dev via vite.config.ts)
 *   2. The JWT token is automatically attached to every request
 *   3. 401 responses automatically clear the token and redirect to /login
 *
 * Usage:
 *   import api from '../services/api';
 *   api.get('/projects')
 *   api.post('/tasks', { title: '...' })
 */

import axios from 'axios';

const api = axios.create({ baseURL: '/api' });

// ── Request interceptor: attach JWT ────────────────────────────────────────
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// ── Response interceptor: handle auth expiry ───────────────────────────────
api.interceptors.response.use(
  (res) => res, // Pass successful responses through unchanged
  (err) => {
    // If the server says the token is invalid/expired, force logout
    if (err.response?.status === 401) {
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    return Promise.reject(err); // Let the calling component handle other errors
  }
);

export default api;
