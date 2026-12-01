import { useState, type FormEvent } from 'react';
import type { Role, User } from '../../types';
import { ROLE_LABELS } from '../../types';
import { DEPARTMENTS } from '../../data/constants';
import { Button, Field, inputCls } from '../ui/ui';

type FormData = Omit<User, 'id'>;

interface Props {
  initial?: User;
  existingEmails: string[];
  onSubmit: (data: FormData) => Promise<void>;
  onCancel: () => void;
}

export function UserForm({ initial, existingEmails, onSubmit, onCancel }: Props) {
  const [f, setF] = useState({
    name: initial?.name ?? '',
    email: initial?.email ?? '',
    role: (initial?.role ?? 'student') as Role,
    department: initial?.department ?? DEPARTMENTS[0],
    studentId: initial?.studentId ?? '',
    phone: initial?.phone ?? '',
    active: initial?.active ?? true,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const validate = () => {
    const e: Record<string, string> = {};
    if (f.name.trim().length < 2) e.name = 'Enter the full name';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim())) e.email = 'Enter a valid email address';
    else if (existingEmails.includes(f.email.trim().toLowerCase())) e.email = 'This email is already used';
    if (f.role === 'student' && f.studentId.trim().length < 4) e.studentId = 'Student ID is required for students';
    if (f.phone && !/^[0-9+\-\s]{7,15}$/.test(f.phone)) e.phone = 'Enter a valid phone number';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = async (ev: FormEvent) => {
    ev.preventDefault();
    if (!validate()) return;
    setSaving(true);
    try {
      await onSubmit({
        name: f.name.trim(), email: f.email.trim().toLowerCase(), role: f.role, department: f.department,
        studentId: f.role === 'student' ? f.studentId.trim().toUpperCase() : undefined,
        phone: f.phone.trim() || undefined, active: f.active,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Full name" error={errors.name}><input className={inputCls} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
        <Field label="Email" error={errors.email}><input type="email" className={inputCls} value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></Field>
        <Field label="Role">
          <select className={inputCls} value={f.role} onChange={(e) => setF({ ...f, role: e.target.value as Role })}>
            {(Object.keys(ROLE_LABELS) as Role[]).map((r) => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
          </select>
        </Field>
        <Field label="Department">
          <select className={inputCls} value={f.department} onChange={(e) => setF({ ...f, department: e.target.value })}>
            {[...DEPARTMENTS, 'Administration', 'Security', 'Maintenance'].map((d) => <option key={d}>{d}</option>)}
          </select>
        </Field>
        {f.role === 'student' && (
          <Field label="Student ID" error={errors.studentId}><input className={inputCls} value={f.studentId} onChange={(e) => setF({ ...f, studentId: e.target.value })} /></Field>
        )}
        <Field label="Phone (optional)" error={errors.phone}><input className={inputCls} value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></Field>
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={f.active} onChange={(e) => setF({ ...f, active: e.target.checked })} /> Account active
      </label>
      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>
        <Button type="submit" variant="accent" disabled={saving}>{initial ? 'Save changes' : 'Create user'}</Button>
      </div>
    </form>
  );
}
