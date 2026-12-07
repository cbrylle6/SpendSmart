import { apiRequest } from '../api/client';

export const loginRequest = (email, password) =>
  apiRequest('/auth/login', { method: 'POST', body: { email, password } });

export const registerRequest = (fullName, email, password) =>
  apiRequest('/auth/register', { method: 'POST', body: { fullName, email, password } });

export const fetchCurrentUser = () => apiRequest('/auth/me');

export const updateProfileRequest = (fullName, email) =>
  apiRequest('/auth/profile', { method: 'PUT', body: { fullName, email } });

export const changePasswordRequest = (currentPassword, newPassword) =>
  apiRequest('/auth/password', { method: 'PUT', body: { currentPassword, newPassword } });