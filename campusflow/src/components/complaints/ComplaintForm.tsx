import { useState, type FormEvent } from 'react';
import type { Complaint, ComplaintPriority, User } from '../../types';
import { COMPLAINT_CATEGORIES, DEPARTMENTS } from '../../data/constants';
import type { ComplaintInput } from '../../services/complaints';
import { PRIORITIES, getPhotos } from '../../utils/complaints';
import { Button, Field, inputCls } from '../ui/ui';
import { PhotoPicker } from './PhotoPicker';

interface Props {
  initial?: Complaint;
  user: User;
  onSubmit: (data: ComplaintInput) => Promise<void>;
  onCancel: () => void;
}

export function ComplaintForm({ initial, user, onSubmit, onCancel }: Props) {
  const [f, setF] = useState({
    title: initial?.title ?? '',
    description: initial?.description ?? '',
    category: initial && COMPLAINT_CATEGORIES.includes(initial.category) ? initial.category : COMPLAINT_CATEGORIES[0],
    department: initial?.department ?? (DEPARTMENTS.includes(user.department) ? user.department : DEPARTMENTS[0]),
    location: initial?.location ?? '',
    priority: (initial?.priority ?? 'medium') as ComplaintPriority,
  });
  const [photos, setPhotos] = useState<string[]>(initial ? getPhotos(initial) : []);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const validate = () => {
    const e: Record<string, string> = {};
    if (f.title.trim().length < 5) e.title = 'Enter a short title (at least 5 characters)';
    if (f.description.trim().length < 10) e.description = 'Describe the problem in detail (at least 10 characters)';
    if (f.location.trim().length < 2) e.location = 'Enter the location or room number';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = async (ev: FormEvent) => {
    ev.preventDefault();
    if (!validate()) return;
    setSaving(true);
    try {
      await onSubmit({ ...f, photos });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <Field label="Complaint title" error={errors.title}>
        <input className={inputCls} value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} />
      </Field>
      <Field label="Detailed description" error={errors.description}>
        <textarea className={inputCls} rows={4} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Category">
          <select className={inputCls} value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })}>
            {COMPLAINT_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select>
        </Field>
        <Field label="Priority">
          <select className={inputCls} value={f.priority} onChange={(e) => setF({ ...f, priority: e.target.value as ComplaintPriority })}>
            {PRIORITIES.map((p) => <option key={p} value={p}>{p.charAt(0).toUpperCase() + p.slice(1)}</option>)}
          </select>
        </Field>
        <Field label="Department">
          <select className={inputCls} value={f.department} onChange={(e) => setF({ ...f, department: e.target.value })}>
            {DEPARTMENTS.map((d) => <option key={d}>{d}</option>)}
          </select>
        </Field>
        <Field label="Location / room number" error={errors.location}>
          <input className={inputCls} placeholder="e.g. F-202 or Block A washroom" value={f.location} onChange={(e) => setF({ ...f, location: e.target.value })} />
        </Field>
      </div>
      <PhotoPicker value={photos} onChange={setPhotos} />
      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>
        <Button type="submit" variant="accent" disabled={saving}>{initial ? 'Save changes' : 'Submit complaint'}</Button>
      </div>
    </form>
  );
}
