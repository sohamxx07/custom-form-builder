import axios from 'axios';

const PUBLIC_PATHS = ['/', '/login', '/register', '/pricing', '/privacy', '/terms'];
const AUTH_CREDENTIAL_ENDPOINTS = ['/auth/login', '/auth/register', '/auth/google'];

let isRedirectingToLogin = false;

/**
 * Checks whether a browser route path is public and must never force an auth redirect.
 */
export const isPublicAppPath = (pathname = '/') => {
  const cleanPath = String(pathname || '/').split('?')[0];
  if (PUBLIC_PATHS.includes(cleanPath)) return true;
  if (cleanPath.startsWith('/public/')) return true;
  return false;
};

/**
 * Checks whether an API request URL is a login/registration credential endpoint whose
 * 401 error represents invalid credentials rather than an expired session token.
 */
export const isAuthCredentialEndpoint = (url = '') => {
  const normalized = String(url || '').split('?')[0];
  return AUTH_CREDENTIAL_ENDPOINTS.some(
    (endpoint) => normalized === endpoint || normalized.endsWith(endpoint)
  );
};

export const clearStoredAuthState = (storage = typeof window !== 'undefined' ? window.localStorage : null) => {
  try {
    storage?.removeItem('token');
    storage?.removeItem('user');
  } catch {
    // Ignore storage access failures in restricted environments
  }

  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
    window.dispatchEvent(new CustomEvent('cloudforms:auth-expired'));
  }
};

export const resetRedirectLock = () => {
  isRedirectingToLogin = false;
};

/**
 * Handles HTTP 401 responses without interrupting public routes or creating redirect loops.
 */
export const handleUnauthorizedError = (error, runtimeWindow = typeof window !== 'undefined' ? window : null) => {
  if (error?.response?.status !== 401) {
    return;
  }

  const requestUrl = error?.config?.url || '';
  if (isAuthCredentialEndpoint(requestUrl)) {
    return;
  }

  let hadStoredToken = false;
  try {
    hadStoredToken = Boolean(runtimeWindow?.localStorage?.getItem('token'));
  } catch {
    hadStoredToken = false;
  }

  const headers = error?.config?.headers || {};
  const sentAuthHeader = Boolean(headers.Authorization || headers.authorization);

  if (!hadStoredToken && !sentAuthHeader) {
    return;
  }

  clearStoredAuthState(runtimeWindow?.localStorage);

  const currentPath = runtimeWindow?.location?.pathname || '/';
  if (isPublicAppPath(currentPath) || currentPath === '/login') {
    return;
  }

  if (!isRedirectingToLogin && runtimeWindow?.location) {
    isRedirectingToLogin = true;
    runtimeWindow.location.replace('/login');
  }
};

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor: attach Authorization header if token exists
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor: safely clear expired/invalid tokens and redirect only protected routes
api.interceptors.response.use(
  (response) => response,
  (error) => {
    handleUnauthorizedError(error);
    return Promise.reject(error);
  }
);

export default api;
