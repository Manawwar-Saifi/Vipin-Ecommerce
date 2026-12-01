import { Navigate, useLocation } from 'react-router-dom';
import useAuthStore from '../store/authStore';

/**
 * Protects routes that require authentication.
 *
 * Usage:
 *   <Route path="/profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
 *   <Route path="/admin" element={<ProtectedRoute roles={['admin', 'super_admin']}><AdminPage /></ProtectedRoute>} />
 */

export default function ProtectedRoute({ children, roles }) {
  const { user, isAuthenticated, isLoading } = useAuthStore();
  const location = useLocation();

  // Still checking auth — show nothing (or a spinner)
  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#1e88ff]" />
      </div>
    );
  }

  // Not logged in — redirect to login
  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // Role check (if specified)
  if (roles && !roles.includes(user?.role)) {
    return <Navigate to="/" replace />;
  }

  return children;
}
