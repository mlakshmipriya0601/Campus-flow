import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bell, ChevronDown, LogOut, Menu, Repeat, UserCircle } from 'lucide-react';
import { useAuth, useUser } from '../context/AuthContext';
import { useCollection } from '../hooks/useCollection';
import { useClickOutside } from '../hooks/useClickOutside';
import { useMyNotifications } from '../hooks/useMyNotifications';
import { notificationsApi, usersApi } from '../services';
import { ROLE_LABELS, type Role } from '../types';
import { prettyDateTime } from '../utils/date';
import { EmptyState } from '../components/ui/ui';

export function Topbar({ onMenu }: { onMenu: () => void }) {
  const user = useUser();
  const { login, logout } = useAuth();
  const navigate = useNavigate();
  const { notifications, unread } = useMyNotifications();
  const { items: users } = useCollection(usersApi);

  const [bellOpen, setBellOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const bellRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  useClickOutside(bellRef, () => setBellOpen(false));
  useClickOutside(menuRef, () => setMenuOpen(false));

  useEffect(() => {
    setBellOpen(false);
    setMenuOpen(false);
  }, [navigate]);

  // One demo user per role for the role switcher.
  const demoUsers = (Object.keys(ROLE_LABELS) as Role[])
    .map((r) => users.find((u) => u.role === r && u.active))
    .filter((u): u is NonNullable<typeof u> => !!u);

  const switchTo = async (id: string) => {
    await login(id);
    setMenuOpen(false);
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-line bg-white px-4 sm:px-6">
      <div className="flex items-center gap-3">
        <button className="lg:hidden" onClick={onMenu} aria-label="Open menu"><Menu className="h-5 w-5" /></button>
        <span className="rounded-full bg-warning/10 px-2.5 py-1 text-xs font-medium text-warning">Demo data · stored in this browser only</span>
      </div>

      <div className="flex items-center gap-2">
        {/* Notifications panel */}
        <div className="relative" ref={bellRef}>
          <button className="relative rounded-md p-2 hover:bg-slate-100" onClick={() => setBellOpen(!bellOpen)} aria-label="Notifications">
            <Bell className="h-5 w-5" />
            {unread > 0 && (
              <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-danger px-1 text-[10px] font-semibold text-white">{unread}</span>
            )}
          </button>
          {bellOpen && (
            <div className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-lg border border-line bg-white shadow-lg">
              <div className="border-b border-line px-4 py-2.5 text-sm font-semibold text-navy">Notifications</div>
              {notifications.length === 0 ? (
                <EmptyState title="You're all caught up" />
              ) : (
                <ul className="max-h-72 divide-y divide-line overflow-y-auto">
                  {notifications.slice(0, 5).map((n) => (
                    <li key={n.id}>
                      <button
                        className="block w-full px-4 py-2.5 text-left hover:bg-slate-50"
                        onClick={() => notificationsApi.update(n.id, { read: true })}
                      >
                        <p className={`text-sm ${n.read ? '' : 'font-semibold'}`}>{n.title}</p>
                        <p className="text-xs text-slate-500">{n.message}</p>
                        <p className="mt-0.5 text-[11px] text-slate-400">{prettyDateTime(n.createdAt)}</p>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              <Link to="/notifications" onClick={() => setBellOpen(false)} className="block border-t border-line px-4 py-2.5 text-center text-sm font-medium text-teal hover:bg-slate-50">
                View all
              </Link>
            </div>
          )}
        </div>

        {/* Profile menu with demo role switcher */}
        <div className="relative" ref={menuRef}>
          <button className="flex items-center gap-2 rounded-md px-2 py-1.5 hover:bg-slate-100" onClick={() => setMenuOpen(!menuOpen)}>
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-navy text-sm font-semibold text-white">{user.name.charAt(0)}</span>
            <span className="hidden text-left sm:block">
              <span className="block text-sm font-medium leading-tight">{user.name}</span>
              <span className="block text-xs text-slate-500">{ROLE_LABELS[user.role]}</span>
            </span>
            <ChevronDown className="h-4 w-4 text-slate-400" />
          </button>
          {menuOpen && (
            <div className="absolute right-0 mt-2 w-64 rounded-lg border border-line bg-white py-1 shadow-lg">
              <Link to="/profile" onClick={() => setMenuOpen(false)} className="flex items-center gap-2 px-4 py-2 text-sm hover:bg-slate-50">
                <UserCircle className="h-4 w-4" /> My profile
              </Link>
              <div className="border-t border-line px-4 pb-1 pt-2 text-xs font-medium uppercase tracking-wide text-slate-400">
                <Repeat className="mr-1 inline h-3 w-3" /> Switch demo role
              </div>
              <div className="max-h-56 overflow-y-auto">
                {demoUsers.map((u) => (
                  <button
                    key={u.id}
                    onClick={() => switchTo(u.id)}
                    className={`block w-full px-4 py-1.5 text-left text-sm hover:bg-slate-50 ${u.id === user.id ? 'font-semibold text-teal' : ''}`}
                  >
                    {ROLE_LABELS[u.role]}
                  </button>
                ))}
              </div>
              <button
                onClick={() => { logout(); navigate('/login'); }}
                className="flex w-full items-center gap-2 border-t border-line px-4 py-2 text-sm text-danger hover:bg-slate-50"
              >
                <LogOut className="h-4 w-4" /> Sign out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
