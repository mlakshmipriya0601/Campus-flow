import { useEffect, useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { GraduationCap } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { usersApi } from '../services';
import { ROLE_DESCRIPTIONS, ROLE_LABELS, type Role, type User } from '../types';
import { LoadingState } from '../components/ui/ui';

export default function LoginPage() {
  const { user, login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [users, setUsers] = useState<User[] | null>(null);

  useEffect(() => {
    usersApi.list().then(setUsers);
  }, []);

  if (user) return <Navigate to="/" replace />;

  const roles = Object.keys(ROLE_LABELS) as Role[];

  const signIn = async (u: User) => {
    try {
      await login(u.id);
      navigate((location.state as { from?: string } | null)?.from ?? '/', { replace: true });
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  return (
    <div className="min-h-screen bg-page px-4 py-10">
      <div className="mx-auto max-w-4xl">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-lg bg-navy">
            <GraduationCap className="h-7 w-7 text-teal" />
          </div>
          <h1 className="text-2xl font-semibold text-navy">CampusFlow</h1>
          <p className="mt-1 text-sm text-slate-500">Single Campus Operations Management</p>
        </div>

        <div className="mb-5 rounded-md border border-warning/30 bg-warning/5 p-3 text-sm text-warning">
          <strong>Demo sign-in.</strong> Pick any role to explore. There are no passwords and no real authentication —
          real login will come from the Python backend later. All data is fictional and stored in this browser.
        </div>

        {!users ? (
          <LoadingState />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {roles.map((role) => {
              const u = users.find((x) => x.role === role && x.active);
              return (
                <button
                  key={role}
                  disabled={!u}
                  onClick={() => u && signIn(u)}
                  className="rounded-lg border border-line bg-white p-4 text-left shadow-sm transition hover:border-teal hover:shadow disabled:opacity-50"
                >
                  <p className="font-semibold text-navy">{ROLE_LABELS[role]}</p>
                  <p className="mt-0.5 text-sm text-slate-500">{ROLE_DESCRIPTIONS[role]}</p>
                  <p className="mt-2 text-xs text-teal">{u ? `Sign in as ${u.name}` : 'No active user for this role'}</p>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
