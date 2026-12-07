import { apiRequest } from '../api/client';

export const fetchBudgets = () => apiRequest('/budgets');
export const fetchBudget = (id) => apiRequest(`/budgets/${id}`);
export const createBudget = (payload) => apiRequest('/budgets', { method: 'POST', body: payload });
export const updateBudget = (id, payload) =>
  apiRequest(`/budgets/${id}`, { method: 'PUT', body: payload });
export const deleteBudget = (id) => apiRequest(`/budgets/${id}`, { method: 'DELETE' });