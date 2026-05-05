/**
 * components/ProtectedRoute.tsx — Route guard component
 *
 * Wraps a route to enforce authentication and optional role-based access.
 *
 * Behaviour:
 *   - While auth state is loading → show a full-screen loading indicator
 *   - No user logged in           → redirect to /login
 *   - Role mismatch               → redirect to /dashboard
 *     (super_admin bypasses all role checks — they can access everything)
 *
 * Usage:
 *   <ProtectedRoute>                    — any authenticated user
 *   <ProtectedRoute role="super_admin"> — super_admin only
 */

import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { UserRole } from '../types';

interface Props {
  children: React.ReactNode;
  role?: UserRole; // If provided, only this role (+ super_admin) can access the route
}

const ProtectedRoute = ({ children, role }: Props) => {
  const { user, loading } = useAuth();

  // Show spinner while the initial /users/me fetch is in progress
  if (loading) return (
    <div style={{
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      height: '100vh', background: 'var(--bg)', color: 'var(--text-muted)',
    }}>
      Loading...
    </div>
  );

  // Not logged in — send to login page
  if (!user) return <Navigate to="/login" replace />;

  // Role check: super_admin always passes; others must match the required role
  if (role && user.role !== role && user.role !== 'super_admin') {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
};

export default ProtectedRoute;
