import { useMemo, useState } from 'react';
import { Eye, FlaskConical, Layers, Pencil, Plus, Search, Trash2, Users } from 'lucide-react';
import { useUser } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useCollection } from '../hooks/useCollection';
import { classroomsApi } from '../services';
import { can } from '../utils/permissions';
import { FACILITIES, FLOORS } from '../data/constants';
import type { Classroom } from '../types';
import { Badge, Button, Card, DemoNote, EmptyState, LoadingState, PageHeader, StatusBadge, inputCls } from '../components/ui/ui';
import { ConfirmDialog, Modal } from '../components/ui/Modal';
import { ClassroomForm } from '../components/classrooms/ClassroomForm';

export default function ClassroomsPage() {
  const user = useUser();
  const toast = useToast();
  const { items, loading } = useCollection(classroomsApi);
  const canWrite = can(user.role, 'classroom.write');

  const [q, setQ] = useState('');
  const [type, setType] = useState('');
  const [floor, setFloor] = useState('');
  const [status, setStatus] = useState('');
  const [facility, setFacility] = useState('');
  const [editing, setEditing] = useState<Classroom | 'new' | null>(null);
  const [viewing, setViewing] = useState<Classroom | null>(null);
  const [deleting, setDeleting] = useState<Classroom | null>(null);

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    return items
      .filter((r) => !s || `${r.roomNumber} ${r.name}`.toLowerCase().includes(s))
      .filter((r) => !type || r.type === type)
      .filter((r) => !floor || r.floor === floor)
      .filter((r) => !status || r.status === status)
      .filter((r) => !facility || r.facilities.includes(facility))
      .sort((a, b) => a.roomNumber.localeCompare(b.roomNumber));
  }, [items, q, type, floor, status, facility]);

  const save = async (data: Omit<Classroom, 'id'>) => {
    try {
      if (editing && editing !== 'new') {
        await classroomsApi.update(editing.id, data);
        toast.success('Room updated');
      } else {
        await classroomsApi.create(data);
        toast.success('Room added');
      }
      setEditing(null);
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  const allFacilities = [...new Set([...FACILITIES, ...items.flatMap((r) => r.facilities)])];

  return (
    <>
      <PageHeader
        title="Classroom Information"
        subtitle="Classrooms and laboratories, capacity, facilities and availability"
        actions={canWrite && <Button variant="accent" icon={Plus} onClick={() => setEditing('new')}>Add room</Button>}
      />
      <DemoNote>Availability is a status set by an administrator. Automatic real-time availability needs a timetable or sensor integration with the backend.</DemoNote>

      <Card className="mb-4 p-3">
        <div className="flex flex-col gap-2 lg:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input className={`${inputCls} pl-9`} placeholder="Search by room number or name" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search rooms" />
          </div>
          <select className={inputCls} value={type} onChange={(e) => setType(e.target.value)} aria-label="Type"><option value="">All types</option><option>Classroom</option><option>Laboratory</option></select>
          <select className={inputCls} value={floor} onChange={(e) => setFloor(e.target.value)} aria-label="Floor"><option value="">All floors</option>{FLOORS.map((f) => <option key={f}>{f}</option>)}</select>
          <select className={inputCls} value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Status"><option value="">Any availability</option><option value="available">Available</option><option value="occupied">Occupied</option><option value="maintenance">Maintenance</option></select>
          <select className={inputCls} value={facility} onChange={(e) => setFacility(e.target.value)} aria-label="Facility"><option value="">Any facility</option>{allFacilities.map((f) => <option key={f}>{f}</option>)}</select>
        </div>
      </Card>

      {loading ? <LoadingState /> : filtered.length === 0 ? (
        <Card><EmptyState title="No rooms match your filters" hint="Clear a filter or add a new room." /></Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((r) => (
            <Card key={r.id} className="p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-medium text-slate-500">{r.roomNumber}</p>
                  <h3 className="font-semibold text-navy">{r.name}</h3>
                </div>
                <StatusBadge status={r.status} />
              </div>
              <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-600">
                <span className="flex items-center gap-1">{r.type === 'Laboratory' ? <FlaskConical className="h-4 w-4" /> : <Layers className="h-4 w-4" />}{r.type}</span>
                <span className="flex items-center gap-1"><Users className="h-4 w-4" />{r.capacity} seats</span>
                <span>{r.floor}</span>
              </div>
              <div className="mt-3 flex flex-wrap gap-1">
                {r.facilities.map((f) => <Badge key={f} tone="info">{f}</Badge>)}
              </div>
              <div className="mt-4 flex gap-1">
                <Button size="sm" variant="outline" icon={Eye} onClick={() => setViewing(r)}>Details</Button>
                {canWrite && <>
                  <Button size="sm" variant="ghost" icon={Pencil} onClick={() => setEditing(r)} aria-label={`Edit ${r.name}`} />
                  <Button size="sm" variant="ghost" icon={Trash2} onClick={() => setDeleting(r)} aria-label={`Delete ${r.name}`} />
                </>}
              </div>
            </Card>
          ))}
        </div>
      )}

      {viewing && (
        <Modal title={`${viewing.roomNumber} · ${viewing.name}`} onClose={() => setViewing(null)}>
          <dl className="grid grid-cols-2 gap-3 text-sm">
            <div><dt className="text-xs text-slate-500">Type</dt><dd>{viewing.type}</dd></div>
            <div><dt className="text-xs text-slate-500">Floor</dt><dd>{viewing.floor}</dd></div>
            <div><dt className="text-xs text-slate-500">Seating capacity</dt><dd>{viewing.capacity}</dd></div>
            <div><dt className="text-xs text-slate-500">Availability</dt><dd><StatusBadge status={viewing.status} /></dd></div>
            <div className="col-span-2">
              <dt className="mb-1 text-xs text-slate-500">Facilities</dt>
              <dd className="flex flex-wrap gap-1">{viewing.facilities.length ? viewing.facilities.map((f) => <Badge key={f} tone="info">{f}</Badge>) : 'None listed'}</dd>
            </div>
            {viewing.notes && <div className="col-span-2"><dt className="text-xs text-slate-500">Notes</dt><dd>{viewing.notes}</dd></div>}
          </dl>
        </Modal>
      )}

      {editing && (
        <Modal title={editing === 'new' ? 'Add room' : 'Edit room'} onClose={() => setEditing(null)} size="lg">
          <ClassroomForm
            initial={editing === 'new' ? undefined : editing}
            existingRooms={items.filter((r) => editing === 'new' || r.id !== editing.id).map((r) => r.roomNumber)}
            onSubmit={save}
            onCancel={() => setEditing(null)}
          />
        </Modal>
      )}

      {deleting && (
        <ConfirmDialog
          danger
          title="Delete room?"
          message={`Delete ${deleting.roomNumber} (${deleting.name})? This cannot be undone.`}
          confirmLabel="Delete"
          onCancel={() => setDeleting(null)}
          onConfirm={async () => { await classroomsApi.remove(deleting.id); toast.success('Room deleted'); setDeleting(null); }}
        />
      )}
    </>
  );
}
