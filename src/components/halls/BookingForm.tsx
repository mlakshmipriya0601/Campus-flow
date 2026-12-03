import { useMemo, useState, type FormEvent } from 'react';
import { CheckCircle2, XCircle } from 'lucide-react';
import { HALLS } from '../../data/constants';
import type { HallBooking } from '../../types';
import { findConflict } from '../../utils/booking';
import { prettyDate, todayStr } from '../../utils/date';
import { Button, Field, inputCls } from '../ui/ui';

export interface BookingFormData {
  hallId: string;
  date: string;
  startTime: string;
  endTime: string;
  purpose: string;
}

interface Props {
  bookings: HallBooking[];
  onSubmit: (data: BookingFormData) => Promise<void>;
  onCancel: () => void;
}

export function BookingForm({ bookings, onSubmit, onCancel }: Props) {
  const [f, setF] = useState<BookingFormData>({ hallId: HALLS[0].id, date: todayStr(), startTime: '10:00', endTime: '11:00', purpose: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const timeOk = !!f.startTime && !!f.endTime && f.startTime < f.endTime;
  const conflict = useMemo(
    () => (timeOk && f.date ? findConflict(bookings, f.hallId, f.date, f.startTime, f.endTime) : undefined),
    [bookings, f, timeOk],
  );
  const sameDay = bookings
    .filter((b) => b.status === 'approved' && b.hallId === f.hallId && b.date === f.date)
    .sort((a, b) => a.startTime.localeCompare(b.startTime));

  const validate = () => {
    const e: Record<string, string> = {};
    if (!f.date) e.date = 'Select a date';
    else if (f.date < todayStr()) e.date = 'Date cannot be in the past';
    if (!f.startTime) e.startTime = 'Select start time';
    if (!f.endTime) e.endTime = 'Select end time';
    else if (f.startTime && f.endTime <= f.startTime) e.endTime = 'End time must be after start time';
    if (f.purpose.trim().length < 5) e.purpose = 'Describe the purpose (at least 5 characters)';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = async (ev: FormEvent) => {
    ev.preventDefault();
    if (!validate() || conflict) return;
    setSaving(true);
    try {
      await onSubmit({ ...f, purpose: f.purpose.trim() });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Hall">
          <select className={inputCls} value={f.hallId} onChange={(e) => setF({ ...f, hallId: e.target.value })}>
            {HALLS.map((h) => <option key={h.id} value={h.id}>{h.name} (capacity {h.capacity})</option>)}
          </select>
        </Field>
        <Field label="Date" error={errors.date}>
          <input type="date" min={todayStr()} className={inputCls} value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} />
        </Field>
        <Field label="Start time" error={errors.startTime}>
          <input type="time" className={inputCls} value={f.startTime} onChange={(e) => setF({ ...f, startTime: e.target.value })} />
        </Field>
        <Field label="End time" error={errors.endTime}>
          <input type="time" className={inputCls} value={f.endTime} onChange={(e) => setF({ ...f, endTime: e.target.value })} />
        </Field>
      </div>
      <Field label="Purpose" error={errors.purpose}>
        <textarea className={inputCls} rows={2} value={f.purpose} onChange={(e) => setF({ ...f, purpose: e.target.value })} />
      </Field>

      {/* Live availability check */}
      {timeOk && f.date && (
        conflict ? (
          <div className="flex gap-2 rounded-md border border-danger/30 bg-danger/5 p-3 text-sm text-danger" role="alert">
            <XCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>Not available. This hall is already booked on {prettyDate(conflict.date)} from {conflict.startTime} to {conflict.endTime} ({conflict.purpose}). Choose a different time or hall.</span>
          </div>
        ) : (
          <div className="flex gap-2 rounded-md border border-success/30 bg-success/5 p-3 text-sm text-success">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            <span>Available — no confirmed booking overlaps this time. Your request will still need administrator approval.</span>
          </div>
        )
      )}
      {sameDay.length > 0 && (
        <div className="text-xs text-slate-500">
          Confirmed bookings for this hall on {prettyDate(f.date)}: {sameDay.map((b) => `${b.startTime}–${b.endTime}`).join(', ')}
        </div>
      )}

      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>
        <Button type="submit" variant="accent" disabled={saving || !!conflict}>Submit request</Button>
      </div>
    </form>
  );
}
