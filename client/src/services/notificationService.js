import { apiRequest } from '../api/client';

export const fetchNotifications = () => apiRequest('/notifications');
export const markAllNotificationsRead = () =>
  apiRequest('/notifications/read-all', { method: 'POST' });