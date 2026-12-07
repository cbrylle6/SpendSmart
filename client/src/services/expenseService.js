import { apiRequest } from '../api/client';

export const fetchCategories = () => apiRequest('/categories');

// filters: { search, categoryId, from, to }. Empty values are left out.
export function fetchExpenses(filters = {}) {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value) params.set(key, value);
  });
  const queryString = params.toString();
  return apiRequest(`/expenses${queryString ? `?${queryString}` : ''}`);
}

export const fetchExpense = (id) => apiRequest(`/expenses/${id}`);

export const createExpense = (payload) =>
  apiRequest('/expenses', { method: 'POST', body: payload });

export const updateExpense = (id, payload) =>
  apiRequest(`/expenses/${id}`, { method: 'PUT', body: payload });

export const deleteExpense = (id) => apiRequest(`/expenses/${id}`, { method: 'DELETE' });