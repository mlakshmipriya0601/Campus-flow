import { useMemo, useState, type FormEvent } from 'react';
import { CheckCircle2, XCircle } from 'lucide-react';
import type { CampusEvent, HallBooking, User } from '../../types';
import { DEPARTMENTS, EVENT_CATEGORIES, HALLS } from '../../data/constants';
import { OTHER_VENUE, type EventInput } from '../../services/events';
import { findConflict } from '../../utils/booking';
import { prettyDate, todayStr } from '../../utils/date';
import { Button, Field, inputCls } from '../ui/ui';

interface Props {
  initial?: CampusEvent;
  user: User;
  bookings: HallBooking[];
  onSubmit: (data: EventInput) => Promise<void>;
  onCancel: () => void;
}

export function EventForm({ initial, user, bookings, onSubmit, onCancel }: Props) {
  const [f, setF] = useState({
    title: initial?.title ?? '',
    description: initial?.description ?? '',
    category: initial?.category ?? EVENT_CATEGORIES[0],
    department: initial?.department ?? (DEPARTMENTS.includes(user.department) ? user.department : DEPARTMENTS[0]),
    date: initial?.date ?? '',
    startTime: initial?.startTime ?? '10:00',
    endTime: initial?.endTime ?? '12:00',
    hallId: initial ? (initial.hallId ?? OTHER_VENUE) : HALLS[0].id,
    otherVenue: initial && !initial.hallId ? initial.venue : '',
    capacity: String(initial?.capacity ?? ''),
    teamEvent: initial?.teamEvent ?? false,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const hall = HALLS.find((h) => h.id === f.hallId);
  const timeOk = !!f.startTime && !!f.endTime && f.startTime < f.endTime;
  const conflict = useMemo(
    () => (hall && f.date && timeOk ? findConflict(bookings, hall.id, f.date, f.startTime, f.endTime) : undefined),
    [bookings, hall, f.date, f.startTime, f.endTime, timeOk],
  );

  const validate = () => {
    const e: Record<string, string> = {};
    if (f.title.trim().length < 3) e.title = 'Enter an event title (at least 3 characters)';
    if (f.description.trim().length < 10) e.description = 'Enter a description (at least 10 characters)';
    if (!f.date) e.date = 'Select the event date';
    else if (f.date < todayStr()) e.date = 'Date cannot be in the past';
    if (!f.startTime) e.startTime = 'Select start time';
    if (!f.endTime) e.endTime = 'Select end time';
    else if (f.startTime && f.endTime <= f.startTime) e.endTime = 'End time must be after start time';
    const cap = Number(f.capacity);
    if (!Number.isInteger(cap) || cap < 1) e.capacity = 'Capacity must be a whole number of at least 1';
    else if (hall && cap > hall.capacity) e.capacity = `${hall.name} holds ${hall.capacity} people`;
    if (!hall && f.otherVenue.trim().length < 3) e.otherVenue = 'Enter the venue name';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = async (ev: FormEvent) => {
    ev.preventDefault();
    if (!validate() || conflict) return;
    setSaving(true);
    try {
      await onSubmit({ ...f, capacity: Number(f.capacity) });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <Field label="Event title" error={errors.title}>
        <input className={inputCls} value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} />
      </Field>
      <Field label="Description" error={errors.description}>
        <textarea className={inputCls} rows={3} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Category">
          <select className={inputCls} value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })}>
            {EVENT_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select>
        </Field>
        <Field label="Organizing department">
          <select className={inputCls} value={f.department} onChange={(e) => setF({ ...f, department: e.target.value })}>
            {DEPARTMENTS.map((d) => <option key={d}>{d}</option>)}
          </select>
        </Field>
        <Field label="Date" error={errors.date}>
          <input type="date" min={todayStr()} className={inputCls} value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} />
        </Field>
        <Field label="Capacity (participants)" error={errors.capacity}>
          <input type="number" min={1} className={inputCls} value={f.capacity} onChange={(e) => setF({ ...f, capacity: e.target.value })} />
        </Field>
        <Field label="Start time" error={errors.startTime}>
          <input type="time" className={inputCls} value={f.startTime} onChange={(e) => setF({ ...f, startTime: e.target.value })} />
        </Field>
        <Field label="End time" error={errors.endTime}>
          <input type="time" className={inputCls} value={f.endTime} onChange={(e) => setF({ ...f, endTime: e.target.value })} />
        </Field>
        <Field label="Venue" hint="Halls are booked automatically through Hall Booking when the event is approved">
          <select className={inputCls} value={f.hallId} onChange={(e) => setF({ ...f, hallId: e.target.value })}>
            {HALLS.map((h) => <option key={h.id} value={h.id}>{h.name} (capacity {h.capacity})</option>)}
            <option value={OTHER_VENUE}>Other venue (ground, lab, off-site)…</option>
          </select>
        </Field>
        {!hall && (
          <Field label="Venue name" error={errors.otherVenue} hint="Other venues are not booked through Hall Booking">
            <input className={inputCls} value={f.otherVenue} onChange={(e) => setF({ ...f, otherVenue: e.target.value })} />
          </Field>
        )}
      </div>

      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={f.teamEvent} onChange={(e) => setF({ ...f, teamEvent: e.target.checked })} />
        Team event (students register as teams instead of individually)
      </label>

      {hall && f.date && timeOk && (
        conflict ? (
          <div className="flex gap-2 rounded-md border border-danger/30 bg-danger/5 p-3 text-sm text-danger" role="alert">
            <XCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{hall.name} is already booked {conflict.startTime}–{conflict.endTime} on {prettyDate(conflict.date)} ({conflict.purpose}). Choose another time or venue.</span>
          </div>
        ) : (
          <div className="flex gap-2 rounded-md border border-success/30 bg-success/5 p-3 text-sm text-success">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            <span>No confirmed booking overlaps this time. Availability is checked again when the event is approved.</span>
          </div>
        )
      )}

      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>
        <Button type="submit" variant="accent" disabled={saving || !!conflict}>
          {initial ? (initial.status === 'rejected' ? 'Save and resubmit' : 'Save changes') : 'Submit for approval'}
        </Button>
      </div>
    </form>
  );
}
