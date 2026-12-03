import { NavLink } from 'react-router-dom';
import { GraduationCap, X } from 'lucide-react';
import { useUser } from '../context/AuthContext';
import { navFor } from '../routes/navigation';
import { cx } from '../utils/cx';

export function Sidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  const user = useUser();
  const items = navFor(user.role);

  return (
    <>
      {open && <div className="fixed inset-0 z-30 bg-slate-900/40 lg:hidden" onClick={onClose} />}
      <aside
        className={cx(
          'fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-navy text-white transition-transform lg:translate-x-0',
          open ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        <div className="flex h-16 items-center justify-between px-5">
          <div className="flex items-center gap-2 text-lg font-semibold">
            <GraduationCap className="h-6 w-6 text-teal" /> CampusFlow
          </div>
          <button className="lg:hidden" onClick={onClose} aria-label="Close menu"><X className="h-5 w-5" /></button>
        </div>
        <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 pb-4">
          {items.map(({ label, path, icon: Icon }) => (
            <NavLink
              key={path}
              to={path}
              end={path === '/'}
              onClick={onClose}
              className={({ isActive }) =>
                cx(
                  'flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors',
                  isActive ? 'bg-teal text-white' : 'text-slate-200 hover:bg-white/10',
                )
              }
            >
              <Icon className="h-4 w-4 shrink-0" /> {label}
            </NavLink>
          ))}
        </nav>
      </aside>
    </>
  );
}
