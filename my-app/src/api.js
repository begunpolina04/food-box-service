import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '', 
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(undefined, (error) => {
  if (error.response?.status === 401 &&
      error.config?.headers?.Authorization === `Bearer ${localStorage.getItem('token')}` &&
      !error.config.url?.startsWith('/auth/')) {
    window.dispatchEvent(new Event('foodbox-session-expired'));
  }
  return Promise.reject(error);
});

export const fetchPlans = (config) => api.get('/api/plans', config);
export const createPlan = (plan) => api.post('/api/plans', plan);
export const updatePlan = (id, plan) => api.put(`/api/plans/${id}`, plan);
export const deletePlan = (id) => api.delete(`/api/plans/${id}`);

export const loginUser = (data) => api.post('/auth/login', data);
export const requestRegistration = (data) => api.post('/auth/register', data);
export const confirmRegistration = (data) => api.post('/auth/register/confirm', data);
export const requestPasswordReset = (data) => api.post('/auth/password/request', data);
export const resetPassword = (data) => api.post('/auth/password/reset', data);

export const fetchMyOrders = (config) => api.get('/api/orders/my', config);
export const fetchAllOrders = (config) => api.get('/api/orders/all', config);
export const createOrder = (data) => api.post('/api/orders', data);
export const cancelOrder = (id) => api.delete(`/api/orders/${id}`);

export const fetchPlan = (id, config) => api.get(`/api/plans/${encodeURIComponent(id)}`, config);
export const updateOrder = (id, data) => api.patch(`/api/orders/${id}`, data);

export const fetchProfile = (config) => api.get('/profile', config);
export const saveProfile = (data) => api.patch('/profile', data);
export const lookupDeliveryAddress = (point, config) =>
  api.get('/api/delivery/address', { ...config, params: { lat: point.lat, lng: point.lng } });
