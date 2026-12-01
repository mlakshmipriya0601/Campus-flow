import { useState, type FormEvent } from 'react';
import type { Latecomer, User } from '../../types';
import { DEPARTMENTS } from '../../data/constants';
import { Button, Field, inputCls } from '../ui/ui';
import { nowTime, todayStr } from '../../utils/date';

type FormData = Omit<Latecomer, 'id' | 'recordedBy'>;

interface Props {
  initial?: Latecomer;
  students: User[];
  lateAfter: string;
  onSubmit: (data: FormData) => Promise<void>;
  onCancel: () => void;
}

export function LatecomerForm({ initial, students, lateAfter, onSubmit, onCancel }: Props) {
  const [f, setF] = useState<FormData>({
    studentName: initial?.studentName ?? '',
    studentId: initial?.studentId ?? '',
    department: initial?.department ?? DEPARTMENTS[0],
    date: initial?.date ?? todayStr(),
    arrivalTime: initial?.arrivalTime ?? nowTime(),
    reason: initial?.reason ?? '',
    idCollected: initial?.idCollected ?? false,
    idReturned: initial?.idReturned ?? false,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const set = <K extends keyof FormData>(k: K, v: FormData[K]) => setF((p) => ({ ...p, [k]: v }));

  const pickStudent = (id: string) => {
    const s = students.find((x) => x.id === id);
    if (s) setF((p) => ({ ...p, studentName: s.name, studentId: s.studentId ?? '', department: s.department }));
  };

  const validate = () => {
    const e: Record<string, string> = {};
    if (f.studentName.trim().length < 2) e.studentName = 'Enter the student name';
    if (!/^[A-Za-z0-9-]{4,}$/.test(f.studentId.trim())) e.studentId = 'Enter a valid student ID (min 4 letters/numbers)';
    if (!f.date) e.date = 'Select a date';
    if (!f.arrivalTime) e.arrivalTime = 'Select arrival time';
    else if (f.arrivalTime <= lateAfter) e.arrivalTime = `Arrival must be after the cut-off time (${lateAfter})`;
    if (f.idReturned && !f.idCollected) e.idReturned = 'An ID card cannot be returned before it is collected';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = async (ev: FormEvent) => {
    ev.preventDefault();
    if (!validate()) return;
    setSaving(true);
    try {
      await onSubmit({ ...f, studentName: f.studentName.trim(), studentId: f.studentId.trim().toUpperCase() });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      {!initial && (
        <Field label="Quick fill from student list (optional)">
          <select className={inputCls} defaultValue="" onChange={(e) => pickStudent(e.target.value)}>
            <option value="">Select a student…</option>
            {students.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.studentId})</option>)}
          </select>
        </Field>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Student name" error={errors.studentName}>
          <input className={inputCls} value={f.studentName} onChange={(e) => set('studentName', e.target.value)} />
        </Field>
        <Field label="Student ID" error={errors.studentId}>
          <input className={inputCls} value={f.studentId} onChange={(e) => set('studentId', e.target.value)} />
        </Field>
        <Field label="Department">
          <select className={inputCls} value={f.department} onChange={(e) => set('department', e.target.value)}>
            {DEPARTMENTS.map((d) => <option key={d}>{d}</option>)}
          </select>
        </Field>
        <Field label="Reason (optional)">
          <input className={inputCls} value={f.reason} onChange={(e) => set('reason', e.target.value)} />
        </Field>
        <Field label="Date" error={errors.date}>
          <input type="date" className={inputCls} value={f.date} onChange={(e) => set('date', e.target.value)} />
        </Field>
        <Field label="Arrival time" error={errors.arrivalTime} hint={`Late means after ${lateAfter}`}>
          <input type="time" className={inputCls} value={f.arrivalTime} onChange={(e) => set('arrivalTime', e.target.value)} />
        </Field>
      </div>
      <div className="space-y-2 text-sm">
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={f.idCollected} onChange={(e) => { set('idCollected', e.target.checked); if (!e.target.checked) set('idReturned', false); }} />
          ID card collected
        </label>
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={f.idReturned} onChange={(e) => set('idReturned', e.target.checked)} />
          ID card returned
        </label>
        {errors.idReturned && <p className="text-xs text-danger">{errors.idReturned}</p>}
      </div>
      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>
        <Button type="submit" variant="accent" disabled={saving}>{initial ? 'Save changes' : 'Record arrival'}</Button>
      </div>
    </form>
  );
}
