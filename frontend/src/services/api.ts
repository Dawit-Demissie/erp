import axios from 'axios';

const rawApiUrl = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000/api').replace(/\/+$/, '');
export const API_BASE_URL = rawApiUrl.endsWith('/api') ? rawApiUrl : `${rawApiUrl}/api`;
export const API_ORIGIN = API_BASE_URL.replace(/\/api$/, '');

const API = axios.create({
  baseURL: API_BASE_URL,
  timeout: 60000,
  headers: { 'Content-Type': 'application/json' },
});

// Attach user role & auth token from localStorage if present
API.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    try {
      const storedUser = localStorage.getItem('user');
      if (storedUser) {
        const user = JSON.parse(storedUser);
        if (user?.role) {
          config.headers['X-User-Role'] = user.role;
        }
      }
    } catch {
      // Ignore JSON parse errors
    }
  }
  return config;
});

const apiCache = new Map<string, { data: any; expiry: number }>();

export const invalidateApiCache = () => {
  apiCache.clear();
};

// Wrap GET requests with lightweight short-lived caching (2.5s) to eliminate duplicate network bursts
const originalGet = API.get;
API.get = function (url: string, config?: any) {
  // Allow bypassing cache if explicitly requested: config.noCache = true
  if (config?.noCache) {
    return originalGet.call(this, url, config);
  }

  const cacheKey = `${url}_${JSON.stringify(config?.params || {})}`;
  const cached = apiCache.get(cacheKey);
  const now = Date.now();
  if (cached && now < cached.expiry) {
    return Promise.resolve(cached.data);
  }

  return originalGet.call(this, url, config).then((res) => {
    apiCache.set(cacheKey, { data: res, expiry: now + 5000 });
    return res;
  });
};

// Invalidate cache immediately whenever any mutation occurs
API.interceptors.response.use(
  (response) => {
    const method = response.config.method?.toUpperCase();
    if (method && ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
      apiCache.clear();
    }
    return response;
  },
  (error) => Promise.reject(error)
);

export const loginUser = async (credentials: { email: string; password: string }) => {
  const response = await API.post('/auth/login', credentials);
  return response.data;
};

export const registerGuestAccount = async (payload: {
  full_name: string;
  email: string;
  phone_number: string;
  password: string;
}) => {
  const response = await API.post('/auth/register', payload);
  return response.data;
};

export const googleAuthLogin = async (googleData: { email: string; full_name: string; google_id: string }) => {
  const response = await API.post('/auth/google', googleData);
  return response.data;
};

export const initializeChapaPayment = async (payload: {
  amount: number;
  currency?: string;
  email: string;
  first_name: string;
  last_name: string;
  phone_number?: string;
  tx_ref: string;
  return_url?: string;
  title?: string;
  description?: string;
}) => {
  const response = await API.post('/payments/chapa/initialize', payload);
  return response.data;
};

export const verifyChapaPayment = async (txRef: string) => {
  const response = await API.get(`/payments/chapa/verify/${encodeURIComponent(txRef)}`, { noCache: true } as any);
  return response.data;
};

export const savePaymentReceiptApi = async (receipt: any) => {
  const response = await API.post('/payments/receipts', receipt);
  return response.data;
};

export const verifyPaymentReceiptApi = async (code: string) => {
  const response = await API.get(`/payments/receipts/verify/${encodeURIComponent(code)}`, { noCache: true } as any);
  return response.data;
};

export const confirmPaymentReceiptApi = async (code: string, verifiedBy: string) => {
  const response = await API.post(`/payments/receipts/verify/${encodeURIComponent(code)}/confirm`, {
    verified_by: verifiedBy,
  });
  return response.data;
};

export default API;
