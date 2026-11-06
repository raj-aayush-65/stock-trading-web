import { Navigate, Outlet } from 'react-router-dom';
import { SkeletonText, tokens } from '@/ui';
import { useAuth } from './AuthContext';

// (theme not needed here — skeleton reads theme internally)

/**
 * Route guard. While the initial session check runs, show a skeleton (never a
 * flash of the login page). Redirect to /login when unauthenticated.
 */
export function RequireAuth() {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <main style={{ padding: tokens.space.xl, maxWidth: 420, margin: '0 auto' }}>
        <SkeletonText lines={4} />
      </main>
    );
  }

  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return <Outlet />;
}
