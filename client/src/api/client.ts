import axios from 'axios';

export const api = axios.create({
  baseURL: '/api',
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
});

// Attach bearer token as a fallback to the httpOnly cookie (useful across tabs).
export function setAuthToken(token: string | null) {
  if (token) {
    localStorage.setItem('fsoc_token', token);
    api.defaults.headers.common.Authorization = `Bearer ${token}`;
  } else {
    localStorage.removeItem('fsoc_token');
    delete api.defaults.headers.common.Authorization;
  }
}

const stored = localStorage.getItem('fsoc_token');
if (stored) api.defaults.headers.common.Authorization = `Bearer ${stored}`;

export function apiError(e: unknown): string {
  if (axios.isAxiosError(e)) {
    return (e.response?.data as { error?: string })?.error || e.message;
  }
  return 'Unexpected error';
}
