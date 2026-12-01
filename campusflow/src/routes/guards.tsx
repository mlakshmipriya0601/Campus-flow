import type { ReactNode } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { canAccess } from './navigation';
import { LoadingState } from '../components/ui/ui';

/** Redirects to /login when nobody is signed in. */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <LoadingState label="Loading CampusFlow…" />;
  if (!user) return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  return <>{children}</>;
}

/** Blocks a page unless the signed-in role is allowed for that path (see navigation.ts). */
export function RoleGuard({ path, children }: { path: string; children: ReactNode }) {
  const { user } = useAuth();
  if (!user) return null;
  if (!canAccess(user.role, path)) {
    return (
      <div className="mx-auto mt-16 max-w-md rounded-lg border border-line bg-white p-8 text-center shadow-sm">
        <ShieldAlert className="mx-auto mb-3 h-10 w-10 text-danger" />
        <h1 className="text-lg font-semibold text-navy">Access denied</h1>
        <p className="mt-1 text-sm text-slate-500">Your role does not have permission to open this page.</p>
        <Link to="/" className="mt-4 inline-block text-sm font-medium text-teal">Back to dashboard</Link>
      </div>
    );
  }
  return <>{children}</>;
}
