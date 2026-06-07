import axios from 'axios';

export const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
});

api.interceptors.response.use(
  (res) => res.data,
  (err) => {
    console.error('API Error:', err);
    return Promise.reject(err);
  }
);

export interface ApiResponse<T = any> {
  code: number;
  message: string;
  data: T;
}

export const request = <T = any>(...args: Parameters<typeof api.request>): Promise<ApiResponse<T>> =>
  api.request(...args) as any;
