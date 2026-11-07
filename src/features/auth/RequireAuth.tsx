import { Navigate, Outlet } from 'react-router-dom';
import { AppLoading } from '@/ui';
import { useAuth } from './AuthContext';

/**
 * Route guard. While the initial session check runs, show a centered,
 * branded loading state (never a flash of the login page). Redirect to
 * /login when unauthenticated.
 */
export function RequireAuth() {
  const { isAuthenticated, loading } = useAuth();

  if (loading) return <AppLoading />;

  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return <Outlet />;
}
