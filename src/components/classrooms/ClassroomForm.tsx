import { useState, type FormEvent } from 'react';
import type { Classroom, RoomStatus, RoomType } from '../../types';
import { FACILITIES, FLOORS } from '../../data/constants';
import { Button, Field, inputCls } from '../ui/ui';

type FormData = Omit<Classroom, 'id'>;

interface Props {
  initial?: Classroom;
  existingRooms: string[];
  onSubmit: (data: FormData) => Promise<void>;
  onCancel: () => void;
}

export function ClassroomForm({ initial, existingRooms, onSubmit, onCancel }: Props) {
  const [f, setF] = useState({
    roomNumber: initial?.roomNumber ?? '',
    name: initial?.name ?? '',
    type: (initial?.type ?? 'Classroom') as RoomType,
    floor: initial?.floor ?? FLOORS[0],
    capacity: String(initial?.capacity ?? ''),
    facilities: initial?.facilities ?? ([] as string[]),
    otherFacility: '',
    status: (initial?.status ?? 'available') as RoomStatus,
    notes: initial?.notes ?? '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const toggle = (name: string) =>
    setF((p) => ({ ...p, facilities: p.facilities.includes(name) ? p.facilities.filter((x) => x !== name) : [...p.facilities, name] }));

  const validate = () => {
    const e: Record<string, string> = {};
    const num = f.roomNumber.trim();
    if (!num) e.roomNumber = 'Room number is required';
    else if (existingRooms.some((r) => r.toLowerCase() === num.toLowerCase())) e.roomNumber = 'This room number already exists';
    if (f.name.trim().length < 2) e.name = 'Enter a room name';
    const cap = Number(f.capacity);
    if (!Number.isInteger(cap) || cap < 1 || cap > 1000) e.capacity = 'Capacity must be a whole number between 1 and 1000';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = async (ev: FormEvent) => {
    ev.preventDefault();
    if (!validate()) return;
    const extra = f.otherFacility.trim();
    const facilities = extra && !f.facilities.includes(extra) ? [...f.facilities, extra] : f.facilities;
    setSaving(true);
    try {
      await onSubmit({
        roomNumber: f.roomNumber.trim(), name: f.name.trim(), type: f.type, floor: f.floor,
        capacity: Number(f.capacity), facilities, status: f.status, notes: f.notes.trim() || undefined,
      });
    } finally {
      setSaving(false);
    }
  };

  const customFacilities = f.facilities.filter((x) => !FACILITIES.includes(x));

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Room number" error={errors.roomNumber}>
          <input className={inputCls} value={f.roomNumber} onChange={(e) => setF({ ...f, roomNumber: e.target.value })} />
        </Field>
        <Field label="Room name" error={errors.name}>
          <input className={inputCls} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
        </Field>
        <Field label="Type">
          <select className={inputCls} value={f.type} onChange={(e) => setF({ ...f, type: e.target.value as RoomType })}>
            <option>Classroom</option><option>Laboratory</option>
          </select>
        </Field>
        <Field label="Floor">
          <select className={inputCls} value={f.floor} onChange={(e) => setF({ ...f, floor: e.target.value })}>
            {FLOORS.map((x) => <option key={x}>{x}</option>)}
          </select>
        </Field>
        <Field label="Seating capacity" error={errors.capacity}>
          <input type="number" min={1} className={inputCls} value={f.capacity} onChange={(e) => setF({ ...f, capacity: e.target.value })} />
        </Field>
        <Field label="Availability status" hint="Set manually in this demo">
          <select className={inputCls} value={f.status} onChange={(e) => setF({ ...f, status: e.target.value as RoomStatus })}>
            <option value="available">Available</option>
            <option value="occupied">Occupied</option>
            <option value="maintenance">Under maintenance</option>
          </select>
        </Field>
      </div>

      <fieldset>
        <legend className="mb-1 text-sm font-medium">Facilities</legend>
        <div className="grid grid-cols-2 gap-2 text-sm">
          {[...FACILITIES, ...customFacilities].map((name) => (
            <label key={name} className="flex items-center gap-2">
              <input type="checkbox" checked={f.facilities.includes(name)} onChange={() => toggle(name)} /> {name}
            </label>
          ))}
        </div>
        <div className="mt-2">
          <input className={inputCls} placeholder="Other facility (optional)" value={f.otherFacility} onChange={(e) => setF({ ...f, otherFacility: e.target.value })} />
        </div>
      </fieldset>

      <Field label="Notes (optional)">
        <textarea className={inputCls} rows={2} value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} />
      </Field>

      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>
        <Button type="submit" variant="accent" disabled={saving}>{initial ? 'Save changes' : 'Add room'}</Button>
      </div>
    </form>
  );
}
