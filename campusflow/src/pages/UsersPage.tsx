import { useMemo, useState } from 'react';
import { Pencil, Plus, Power, Trash2 } from 'lucide-react';
import { useUser } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useCollection } from '../hooks/useCollection';
import { usersApi } from '../services';
import { ROLE_LABELS, type Role, type User } from '../types';
import { Badge, Button, PageHeader, inputCls } from '../components/ui/ui';
import { DataTable, type Column } from '../components/ui/DataTable';
import { ConfirmDialog, Modal } from '../components/ui/Modal';
import { UserForm } from '../components/users/UserForm';

export default function UsersPage() {
  const me = useUser();
  const toast = useToast();
  const { items, loading } = useCollection(usersApi);
  const [role, setRole] = useState('');
  const [editing, setEditing] = useState<User | 'new' | null>(null);
  const [deleting, setDeleting] = useState<User | null>(null);

  const rows = useMemo(() => items.filter((u) => !role || u.role === role), [items, role]);

  const save = async (data: Omit<User, 'id'>) => {
    try {
      if (editing && editing !== 'new') {
        // Prevent removing the last active Super Admin.
        const admins = items.filter((u) => u.role === 'super_admin' && u.active && u.id !== editing.id);
        if (editing.role === 'super_admin' && (data.role !== 'super_admin' || !data.active) && admins.length === 0) {
          toast.error('At least one active Super Admin is required.');
          return;
        }
        await usersApi.update(editing.id, data);
        toast.success('User updated');
      } else {
        await usersApi.create(data);
        toast.success('User created');
      }
      setEditing(null);
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  const toggleActive = async (u: User) => {
    if (u.id === me.id) { toast.error('You cannot deactivate your own account.'); return; }
    await usersApi.update(u.id, { active: !u.active });
    toast.success(u.active ? 'User deactivated' : 'User activated');
  };

  const columns: Column<User>[] = [
    { key: 'name', header: 'Name', cell: (u) => <div><p className="font-medium">{u.name}</p><p className="text-xs text-slate-500">{u.email}</p></div> },
    { key: 'role', header: 'Role', cell: (u) => <Badge tone="navy">{ROLE_LABELS[u.role]}</Badge> },
    { key: 'dept', header: 'Department', cell: (u) => u.department },
    { key: 'sid', header: 'Student ID', cell: (u) => u.studentId ?? '—' },
    { key: 'st', header: 'Status', cell: (u) => <Badge tone={u.active ? 'success' : 'neutral'}>{u.active ? 'Active' : 'Inactive'}</Badge> },
    {
      key: 'a', header: 'Actions',
      cell: (u) => (
        <div className="flex gap-1">
          <Button size="sm" variant="ghost" icon={Pencil} onClick={() => setEditing(u)} aria-label={`Edit ${u.name}`} />
          <Button size="sm" variant="ghost" icon={Power} onClick={() => toggleActive(u)} aria-label={u.active ? 'Deactivate' : 'Activate'} />
          <Button size="sm" variant="ghost" icon={Trash2} disabled={u.id === me.id} onClick={() => setDeleting(u)} aria-label={`Delete ${u.name}`} />
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader title="User Management" subtitle="Create users and assign roles" actions={<Button variant="accent" icon={Plus} onClick={() => setEditing('new')}>Add user</Button>} />
      <DataTable
        rows={rows}
        rowKey={(u) => u.id}
        loading={loading}
        columns={columns}
        searchText={(u) => `${u.name} ${u.email} ${u.department} ${u.studentId ?? ''}`}
        searchPlaceholder="Search by name, email or department"
        toolbar={
          <select className={inputCls} value={role} onChange={(e) => setRole(e.target.value)} aria-label="Filter by role">
            <option value="">All roles</option>
            {(Object.keys(ROLE_LABELS) as Role[]).map((r) => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
          </select>
        }
      />
      {editing && (
        <Modal title={editing === 'new' ? 'Add user' : 'Edit user'} onClose={() => setEditing(null)} size="lg">
          <UserForm
            initial={editing === 'new' ? undefined : editing}
            existingEmails={items.filter((u) => editing === 'new' || u.id !== editing.id).map((u) => u.email.toLowerCase())}
            onSubmit={save}
            onCancel={() => setEditing(null)}
          />
        </Modal>
      )}
      {deleting && (
        <ConfirmDialog
          danger
          title="Delete user?"
          message={`Delete ${deleting.name}? Their existing records stay, but they can no longer sign in.`}
          confirmLabel="Delete"
          onCancel={() => setDeleting(null)}
          onConfirm={async () => {
            const admins = items.filter((u) => u.role === 'super_admin' && u.active && u.id !== deleting.id);
            if (deleting.role === 'super_admin' && admins.length === 0) { toast.error('At least one active Super Admin is required.'); setDeleting(null); return; }
            await usersApi.remove(deleting.id);
            toast.success('User deleted');
            setDeleting(null);
          }}
        />
      )}
    </>
  );
}
