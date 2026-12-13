import { apiRequest } from '../api/client';

export const loginRequest = (email, password) =>
  apiRequest('/auth/login', { method: 'POST', body: { email, password } });

export const registerRequest = (fullName, email, password) =>
  apiRequest('/auth/register', { method: 'POST', body: { fullName, email, password } });

export const fetchCurrentUser = () => apiRequest('/auth/me');

export const forgotPasswordRequest = (email) =>
  apiRequest('/auth/forgot-password', { method: 'POST', body: { email } });

export const resetPasswordRequest = (token, password) =>
  apiRequest('/auth/reset-password', { method: 'POST', body: { token, password } });