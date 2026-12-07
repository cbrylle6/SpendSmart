import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchDashboardData } from '../services/dashboardService';

const REFRESH_MS = 30000; // reload every 30 seconds

// Loads the dashboard data and keeps it fresh.
// Returns { data, loading, error, updatedAt, refresh }.
export default function useDashboardData(refreshKey) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true); // only true for the very first load
  const [error, setError] = useState('');
  const [updatedAt, setUpdatedAt] = useState(null);
  const latestRequest = useRef(0);

  const load = useCallback(async () => {
    latestRequest.current += 1;
    const myRequest = latestRequest.current;

    try {
      const result = await fetchDashboardData();
      if (myRequest !== latestRequest.current) return; // a newer request replaced this one
      setData(result);
      setUpdatedAt(new Date());
      setError('');
    } catch (err) {
      if (myRequest !== latestRequest.current) return;
      setError(err.message);
    } finally {
      if (myRequest === latestRequest.current) setLoading(false);
    }
  }, []);

  // Load when the page opens and whenever the user moves to another page.
  useEffect(() => {
    load();
    return () => {
      latestRequest.current += 1; // ignore any answer that arrives after this point
    };
  }, [load, refreshKey]);

  // Reload every 30 seconds, and when the user comes back to this browser tab.
  useEffect(() => {
    const timer = setInterval(() => {
      if (!document.hidden) load();
    }, REFRESH_MS);

    function handleVisibility() {
      if (!document.hidden) load();
    }
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [load]);

  return { data, loading, error, updatedAt, refresh: load };
}