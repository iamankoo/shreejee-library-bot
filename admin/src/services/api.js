import axios from 'axios';

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL,
  //baseURL: 'http://localhost:5000/api', // adjust in prod
  withCredentials: true, // for cookies
});

// Request interceptor to add access token
api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('accessToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
}, (error) => {
  return Promise.reject(error);
});

// Response interceptor to handle token refresh automatically
api.interceptors.response.use((response) => response, async (error) => {
  const originalRequest = error.config;
  
  if (error.response?.status === 401 && !originalRequest._retry) {
    originalRequest._retry = true;
    try {
      // attempt to refresh token using httpOnly cookie
      const res = await axios.post('http://localhost:5000/api/auth/refresh', {}, { withCredentials: true });
      if (res.data.success) {
        localStorage.setItem('accessToken', res.data.data.accessToken);
        originalRequest.headers.Authorization = `Bearer ${res.data.data.accessToken}`;
        return api(originalRequest);
      }
    } catch (refreshError) {
      // Refresh failed -> clear storage & redirect to login
      if (typeof window !== 'undefined') {
        localStorage.removeItem('accessToken');
        localStorage.removeItem('admin');
        window.location.href = '/login';
      }
      return Promise.reject(refreshError);
    }
  }
  return Promise.reject(error);
});

export default api;
