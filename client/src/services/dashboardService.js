import { apiRequest } from '../api/client';

// Loads everything the dashboard shows: the totals and charts, plus the budgets with their usage.
export async function fetchDashboardData() {
  const [dashboard, budgetData] = await Promise.all([
    apiRequest('/dashboard'),
    apiRequest('/budgets'),
  ]);
  return { ...dashboard, budgets: budgetData.budgets };
}