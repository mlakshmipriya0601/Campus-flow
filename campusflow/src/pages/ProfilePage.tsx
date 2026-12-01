import { useState, type FormEvent } from 'react';
import { useAuth, useUser } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { usersApi } from '../services';
import { ROLE_LABELS } from '../types';
import { Badge, Button, Card, CardHeader, Field, PageHeader, inputCls } from '../components/ui/ui';

export default function ProfilePage() {
  const user = useUser();
  const { login } = useAuth();
  const toast = useToast();
  const [name, setName] = useState(user.name);
  const [phone, setPhone] = useState(user.phone ?? '');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const save = async (ev: FormEvent) => {
    ev.preventDefault();
    const e: Record<string, string> = {};
    if (name.trim().length < 2) e.name = 'Enter your name';
    if (phone && !/^[0-9+\-\s]{7,15}$/.test(phone)) e.phone = 'Enter a valid phone number';
    setErrors(e);
    if (Object.keys(e).length) return;
    await usersApi.update(user.id, { name: name.trim(), phone: phone.trim() || undefined });
    await login(user.id); // refresh the signed-in user
    toast.success('Profile updated');
  };

  return (
    <>
      <PageHeader title="Profile" />
      <div className="grid max-w-3xl gap-4 md:grid-cols-2">
        <Card>
          <CardHeader title="Account" />
          <dl className="space-y-3 p-4 text-sm">
            <div><dt className="text-xs text-slate-500">Role</dt><dd><Badge tone="navy">{ROLE_LABELS[user.role]}</Badge></dd></div>
            <div><dt className="text-xs text-slate-500">Email</dt><dd>{user.email}</dd></div>
            <div><dt className="text-xs text-slate-500">Department</dt><dd>{user.department}</dd></div>
            {user.studentId && <div><dt className="text-xs text-slate-500">Student ID</dt><dd>{user.studentId}</dd></div>}
            <p className="text-xs text-slate-400">Role and department can only be changed by a Super Admin.</p>
          </dl>
        </Card>
        <Card>
          <CardHeader title="Edit details" />
          <form onSubmit={save} className="space-y-4 p-4" noValidate>
            <Field label="Name" error={errors.name}><input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} /></Field>
            <Field label="Phone" error={errors.phone}><input className={inputCls} value={phone} onChange={(e) => setPhone(e.target.value)} /></Field>
            <Button type="submit" variant="accent">Save changes</Button>
          </form>
        </Card>
      </div>
    </>
  );
}
