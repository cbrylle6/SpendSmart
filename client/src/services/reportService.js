import { apiRequest } from '../api/client';

// group is "day", "week" or "month". from and to are "YYYY-MM-DD".
export function fetchReport({ from, to, group }) {
  const params = new URLSearchParams({ from, to, group });
  return apiRequest(`/reports?${params.toString()}`);
}