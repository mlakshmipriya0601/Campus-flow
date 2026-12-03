import { useState, type FormEvent } from 'react';
import type { User } from '../../types';
import { nowLocalInput } from '../../utils/gatePass';
import { Button, Field, inputCls } from '../ui/ui';

export interface GatePassFormData {
  reason: string;
  expectedExit: string;
  expectedReturn: string;
}

interface Props {
  student: User;
  onSubmit: (data: GatePassFormData) => Promise<void>;
  onCancel: () => void;
}

export function GatePassForm({ student, onSubmit, onCancel }: Props) {
  const [f, setF] = useState<GatePassFormData>({ reason: '', expectedExit: '', expectedReturn: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const validate = () => {
    const e: Record<string, string> = {};
    if (f.reason.trim().length < 5) e.reason = 'Describe the reason (at least 5 characters)';
    if (!f.expectedExit) e.expectedExit = 'Select the expected exit date and time';
    else if (f.expectedExit < nowLocalInput()) e.expectedExit = 'Exit time cannot be in the past';
    if (!f.expectedReturn) e.expectedReturn = 'Select the expected return date and time';
    else if (f.expectedExit && f.expectedReturn <= f.expectedExit) e.expectedReturn = 'Return must be after the exit time';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = async (ev: FormEvent) => {
    ev.preventDefault();
    if (!validate()) return;
    setSaving(true);
    try {
      await onSubmit({ ...f, reason: f.reason.trim() });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <div className="grid gap-2 rounded-md bg-slate-50 p-3 text-sm sm:grid-cols-3">
        <div><p className="text-xs text-slate-500">Student</p><p className="font-medium">{student.name}</p></div>
        <div><p className="text-xs text-slate-500">Student ID</p><p className="font-medium">{student.studentId ?? '—'}</p></div>
        <div><p className="text-xs text-slate-500">Department</p><p className="font-medium">{student.department}</p></div>
      </div>
      <Field label="Reason for leaving" error={errors.reason}>
        <textarea className={inputCls} rows={3} value={f.reason} onChange={(e) => setF({ ...f, reason: e.target.value })} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Expected exit" error={errors.expectedExit}>
          <input type="datetime-local" min={nowLocalInput()} className={inputCls} value={f.expectedExit} onChange={(e) => setF({ ...f, expectedExit: e.target.value })} />
        </Field>
        <Field label="Expected return" error={errors.expectedReturn}>
          <input type="datetime-local" min={f.expectedExit || nowLocalInput()} className={inputCls} value={f.expectedReturn} onChange={(e) => setF({ ...f, expectedReturn: e.target.value })} />
        </Field>
      </div>
      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>
        <Button type="submit" variant="accent" disabled={saving}>Submit request</Button>
      </div>
    </form>
  );
}
