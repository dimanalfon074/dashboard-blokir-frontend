import axios from 'axios';

const BASE_URL = import.meta.env.VITE_API_URL
    ? `${import.meta.env.VITE_API_URL}/api`
    : '/api';

const api = axios.create({
    baseURL: BASE_URL,
    timeout: 30000,
    headers: { 'Content-Type': 'application/json' }
});

// Sisipkan token JWT ke setiap request
api.interceptors.request.use((config) => {
    const token = localStorage.getItem('app_token');
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
});

// Jika 401, hapus sesi dan redirect ke login
api.interceptors.response.use(
    (res) => res,
    (error) => {
        if (error.response?.status === 401) {
            localStorage.removeItem('app_token');
            localStorage.removeItem('app_user');
            window.location.href = '/login';
        }
        return Promise.reject(error);
    }
);

export default api;
