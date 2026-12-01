import { useState } from 'react';
import type { User } from '../../types';
import { Button, Field, inputCls } from '../ui/ui';
import { Modal } from '../ui/Modal';

interface NoteProps {
  title: string;
  label: string;
  minLength?: number; // 0 makes the note optional
  confirmLabel: string;
  danger?: boolean;
  intro?: string;
  onSubmit: (note: string) => Promise<boolean>;
  onClose: () => void;
}

/** One dialog for every "enter a note, then confirm" step (reject, progress, resolution, close, reopen). */
export function NoteDialog({ title, label, minLength = 3, confirmLabel, danger, intro, onSubmit, onClose }: NoteProps) {
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (note.trim().length < minLength) { setError(`Please enter at least ${minLength} characters`); return; }
    setError('');
    setBusy(true);
    const ok = await onSubmit(note.trim());
    setBusy(false);
    if (ok) onClose();
  };

  return (
    <Modal title={title} onClose={onClose}>
      {intro && <p className="mb-3 text-sm">{intro}</p>}
      <Field label={label} error={error}>
        <textarea className={inputCls} rows={4} value={note} onChange={(e) => setNote(e.target.value)} />
      </Field>
      <div className="mt-4 flex justify-end gap-2">
        <Button variant="outline" onClick={onClose}>Back</Button>
        <Button variant={danger ? 'danger' : 'accent'} disabled={busy} onClick={submit}>{confirmLabel}</Button>
      </div>
    </Modal>
  );
}

interface AssignProps {
  staff: User[];
  currentId?: string;
  onSubmit: (maintenanceId: string, note: string) => Promise<boolean>;
  onClose: () => void;
}

export function AssignDialog({ staff, currentId, onSubmit, onClose }: AssignProps) {
  const [id, setId] = useState(staff.find((s) => s.id !== currentId)?.id ?? '');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!id) { setError('Select a Maintenance Staff member'); return; }
    setError('');
    setBusy(true);
    const ok = await onSubmit(id, note);
    setBusy(false);
    if (ok) onClose();
  };

  return (
    <Modal title={currentId ? 'Reassign complaint' : 'Assign complaint'} onClose={onClose}>
      {staff.length === 0 ? (
        <p className="text-sm text-danger">There is no active Maintenance Staff user. A Super Admin can add one in User Management.</p>
      ) : (
        <div className="space-y-4">
          <Field label="Maintenance staff" error={error}>
            <select className={inputCls} value={id} onChange={(e) => setId(e.target.value)}>
              <option value="">Select…</option>
              {staff.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </Field>
          <Field label="Instructions (optional)">
            <textarea className={inputCls} rows={3} value={note} onChange={(e) => setNote(e.target.value)} />
          </Field>
        </div>
      )}
      <div className="mt-4 flex justify-end gap-2">
        <Button variant="outline" onClick={onClose}>Back</Button>
        <Button variant="accent" disabled={busy || staff.length === 0} onClick={submit}>{currentId ? 'Reassign' : 'Assign'}</Button>
      </div>
    </Modal>
  );
}
