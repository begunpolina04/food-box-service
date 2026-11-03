import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3000', 
});

// Перехватчик для добавления JWT-токена
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// --- МАРШРУТЫ ДЛЯ ПЛАНОВ ---
// В fetchPlans добавлен аргумент config, чтобы принимать signal от AbortController
export const fetchPlans = (config) => api.get('/api/plans', config);
export const createPlan = (plan) => api.post('/api/plans', plan);
export const updatePlan = (id, plan) => api.put(`/api/plans/${id}`, plan);
export const deletePlan = (id) => api.delete(`/api/plans/${id}`);

// --- МАРШРУТЫ ДЛЯ АВТОРИЗАЦИИ ---
export const loginUser = (data) => api.post('/auth/login', data);
export const registerUser = (data) => api.post('/auth/register', data);