import axios, { type AxiosError } from 'axios';
import { useAuthStore } from '@/stores/auth';

export const api = axios.create({
  baseURL: '/api',
  timeout: 20000,
});

api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().token;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export interface ApiError {
  success: false;
  error: { code?: string; message: string; details?: unknown };
}

export function getApiErrorMessage(err: unknown): string {
  if (axios.isAxiosError(err)) {
    const data = (err as AxiosError<ApiError>).response?.data;
    if (data?.error?.message) return data.error.message;
    if (err.code === 'ECONNABORTED') return 'การเชื่อมต่อหมดเวลา กรุณาลองอีกครั้ง';
  }
  return 'ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ กรุณาลองใหม่อีกครั้ง';
}

export function isAuthError(err: unknown): boolean {
  if (axios.isAxiosError(err)) {
    const status = err.response?.status;
    const code = (err.response?.data as ApiError)?.error?.code;
    return status === 401 || code === 'FORBIDDEN';
  }
  return false;
}

export default api;