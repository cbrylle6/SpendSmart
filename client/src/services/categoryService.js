import { apiRequest } from '../api/client';

export const fetchCategorySummary = () => apiRequest('/categories/summary');