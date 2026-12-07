import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

// Wraps Login and Register: someone who is already logged in is sent to the dashboard.
export default function GuestRoute() {
  const { user, loading } = useAuth();

  if (loading) {
    return <p className="page-message">Checking your session...</p>;
  }
  if (user) {
    return <Navigate to="/dashboard" replace />;
  }
  return <Outlet />;
}