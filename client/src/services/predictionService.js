import { apiRequest } from '../api/client';

// Asks the AI for the most likely categories for an expense description.
export const predictCategoryRequest = (description) =>
  apiRequest('/predict/category', { method: 'POST', body: { description } });