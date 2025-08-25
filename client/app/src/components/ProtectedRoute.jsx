// src/components/ProtectedRoute.jsx
import { Outlet, Navigate } from 'react-router-dom';
import { useAuth } from './contexts/AuthContext';

export default function ProtectedRoute() {
  const { user, loading } = useAuth();

    // If still checking auth, show loading spinner instead of null
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/" replace />;
  }

  return (
    <>
      <Outlet />
    </>
  );
}
