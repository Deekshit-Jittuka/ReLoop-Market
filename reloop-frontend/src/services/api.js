import axios from 'axios';

export const TOKEN_KEY = 'reloop_token';

const api = axios.create({
  baseURL: `${import.meta.env.VITE_API_BASE_URL || ''}/api`,
  headers: { 'Content-Type': 'application/json' },
});

// Attach the JWT to every request.
api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  // Let the browser set the multipart boundary itself.
  if (config.data instanceof FormData) delete config.headers['Content-Type'];
  return config;
});

// An expired or invalid token logs the user out (login and register calls are excluded).
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const url = error.config?.url || '';
    if (error.response?.status === 401 && !url.includes('/auth/login') && !url.includes('/auth/register')) {
      window.dispatchEvent(new Event('reloop:unauthorized'));
    }
    return Promise.reject(error);
  }
);

/** Best human-readable message from a failed request. */
export function errorMessage(error) {
  if (error?.response?.data?.message) return error.response.data.message;
  if (error?.code === 'ERR_NETWORK') return 'Cannot reach the server. Check that the backend is running.';
  return error?.message || 'Something went wrong';
}

/** Field-level validation messages from the backend, if any. */
export function fieldErrors(error) {
  return error?.response?.data?.fieldErrors || {};
}

export default api;
