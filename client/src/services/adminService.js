import { apiRequest } from '../api/client';

export const fetchAdminOverview = () => apiRequest('/admin/overview');
export const fetchAdminActivity = () => apiRequest('/admin/activity');

// filters: { search, status }. Empty values are left out.
export function fetchAdminUsers(filters = {}) {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value) params.set(key, value);
  });
  const queryString = params.toString();
  return apiRequest(`/admin/users${queryString ? `?${queryString}` : ''}`);
}

// status is "active" or "suspended".
export const setUserStatus = (id, status) =>
  apiRequest(`/admin/users/${id}/status`, { method: 'PUT', body: { status } });