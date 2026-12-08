import axios from 'axios';

const baseURL = import.meta.env.VITE_API_BASE_URL || '/api/v1';

const api = axios.create({
  baseURL,
  withCredentials: true,
  timeout: 20000
});

let inMemoryToken = null;
let refreshPromise = null;
let lastRefreshedAt = 0;
let sessionExpiredHandler = null;

export const setApiAccessToken = (token) => {
  inMemoryToken = token || null;
  if (token) {
    lastRefreshedAt = Date.now();
  }
};

export const setSessionExpiredHandler = (handler) => {
  sessionExpiredHandler = handler;
};

/**
 * Single deduplicated session refresh shared across AuthContext and Axios interceptors.
 */
export const refreshAuthSession = async () => {
  if (refreshPromise) {
    return refreshPromise;
  }

  refreshPromise = api
    .post('/auth/refresh')
    .then((res) => {
      const { accessToken } = res.data?.data || {};
      if (accessToken) {
        setApiAccessToken(accessToken);
      }
      return res.data.data;
    })
    .catch((err) => {
      setApiAccessToken(null);
      if (typeof window !== 'undefined') {
        window.localStorage.removeItem('aap_admin_session');
      }
      if (sessionExpiredHandler) {
        sessionExpiredHandler();
      }
      throw err;
    })
    .finally(() => {
      refreshPromise = null;
    });

  return refreshPromise;
};

api.interceptors.request.use((config) => {
  if (inMemoryToken) {
    config.headers.Authorization = `Bearer ${inMemoryToken}`;
    config._sentToken = inMemoryToken;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    if (
      error.response?.status === 401 &&
      !original?._retry &&
      !original?.url?.includes('/auth/login') &&
      !original?.url?.includes('/auth/refresh')
    ) {
      original._retry = true;
      try {
        // If another concurrent request already refreshed the token since this request was sent,
        // retry directly without issuing a redundant /auth/refresh call.
        if (
          inMemoryToken &&
          ((original._sentToken && inMemoryToken !== original._sentToken) ||
            Date.now() - lastRefreshedAt < 3000)
        ) {
          original.headers.Authorization = `Bearer ${inMemoryToken}`;
          return api(original);
        }

        const data = await refreshAuthSession();
        const newToken = data?.accessToken;
        if (newToken) {
          original.headers.Authorization = `Bearer ${newToken}`;
          return api(original);
        }
      } catch {
        // refreshAuthSession already cleared token and notified AuthContext
      }
    }
    return Promise.reject(error);
  }
);

export const extractErrorMessage = (err, fallback = 'Something went wrong. Please try again.') =>
  err?.response?.data?.message || err?.message || fallback;

export default api;
