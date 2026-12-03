import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarCheck, CalendarDays, Eye, Hourglass, Pencil, Plus, Trash2, Users } from 'lucide-react';
import { useUser } from '../context/AuthContext';
import { useCollection } from '../hooks/useCollection';
import { useEventAction } from '../hooks/useEventAction';
import { eventsApi, hallBookingsApi, registrationsApi } from '../services';
import { deleteEvent, submitEvent, updateEvent, type EventInput } from '../services/events';
import { can } from '../utils/permissions';
import { canEditEvent, canManageEvent, canSeeEvent, isUpcoming, timeRange } from '../utils/events';
import { prettyDate } from '../utils/date';
import { EVENT_CATEGORIES } from '../data/constants';
import type { CampusEvent } from '../types';
import { Badge, Button, PageHeader, StatCard, StatusBadge, inputCls } from '../components/ui/ui';
import { DataTable, type Column } from '../components/ui/DataTable';
import { ConfirmDialog, Modal } from '../components/ui/Modal';
import { EventForm } from '../components/events/EventForm';
import { EventDecision } from '../components/events/EventDecision';

export default function EventsPage() {
  const user = useUser();
  const run = useEventAction();
  const { items, loading } = useCollection(eventsApi);
  const { items: regs } = useCollection(registrationsApi);
  const { items: bookings } = useCollection(hallBookingsApi);
  const canCreate = can(user.role, 'event.create');
  const isStudent = can(user.role, 'event.register');

  const [status, setStatus] = useState('');
  const [category, setCategory] = useState('');
  const [editing, setEditing] = useState<CampusEvent | 'new' | null>(null);
  const [deleting, setDeleting] = useState<CampusEvent | null>(null);

  const visible = useMemo(() => items.filter((e) => canSeeEvent(user, e)), [items, user]);
  const rows = useMemo(
    () =>
      visible
        .filter((e) => !status || e.status === status)
        .filter((e) => !category || e.category === category)
        .sort((a, b) => b.date.localeCompare(a.date)),
    [visible, status, category],
  );

  const countFor = (id: string) => regs.filter((r) => r.eventId === id).length;
  const myRegIds = new Set(regs.filter((r) => r.userId === user.id).map((r) => r.eventId));

  const save = async (data: EventInput) => {
    const editingEvent = editing && editing !== 'new' ? editing : null;
    const done = await run<boolean | CampusEvent>(
      () => (editingEvent ? updateEvent(editingEvent.id, user, data) : submitEvent(user, data)),
      (r) => (editingEvent ? (r === true ? 'Event updated and resubmitted for approval' : 'Event updated') : 'Event submitted for approval'),
    );
    if (done) setEditing(null);
  };

  const columns: Column<CampusEvent>[] = [
    {
      key: 'title', header: 'Event',
      cell: (e) => (
        <div>
          <Link to={`/events/${e.id}`} className="font-medium text-navy hover:text-teal">{e.title}</Link>
          <p className="text-xs text-slate-500">{e.category} · {e.department}</p>
          {e.status === 'rejected' && e.rejectReason && <p className="text-xs text-danger">Reason: {e.rejectReason}</p>}
        </div>
      ),
    },
    { key: 'when', header: 'Date & time', cell: (e) => <span className="whitespace-nowrap">{prettyDate(e.date)} · {timeRange(e)}</span> },
    { key: 'venue', header: 'Venue', cell: (e) => e.venue },
    { key: 'org', header: 'Organizer', cell: (e) => e.organizerName },
    {
      key: 'reg', header: 'Registered',
      cell: (e) => (
        <span className="whitespace-nowrap">
          {countFor(e.id)} / {e.capacity} {e.teamEvent && <Badge tone="info">Team</Badge>}
        </span>
      ),
    },
    {
      key: 'st', header: 'Status',
      cell: (e) => (
        <div className="flex flex-wrap items-center gap-1">
          <StatusBadge status={e.status} />
          {isStudent && myRegIds.has(e.id) && <Badge tone="success">Registered</Badge>}
        </div>
      ),
    },
    {
      key: 'act', header: 'Actions',
      cell: (e) => (
        <div className="flex flex-wrap gap-1">
          <Link to={`/events/${e.id}`} aria-label={`View ${e.title}`} className="inline-flex items-center rounded-md px-2.5 py-1.5 text-xs hover:bg-slate-100"><Eye className="h-4 w-4" /></Link>
          <EventDecision event={e} />
          {canEditEvent(user, e) && <Button size="sm" variant="ghost" icon={Pencil} aria-label={`Edit ${e.title}`} onClick={() => setEditing(e)} />}
          {canManageEvent(user, e) && (e.status === 'pending' || e.status === 'rejected') && (
            <Button size="sm" variant="ghost" icon={Trash2} aria-label={`Delete ${e.title}`} onClick={() => setDeleting(e)} />
          )}
        </div>
      ),
    },
  ];

  const subtitle = isStudent ? 'Browse upcoming events and register'
    : can(user.role, 'event.approve') ? 'Review event proposals and monitor registrations'
    : user.role === 'hod' ? `Events organised by ${user.department} and open campus events`
    : 'Create events, manage registrations, attendance and certificates';

  return (
    <>
      <PageHeader
        title="College Events"
        subtitle={subtitle}
        actions={canCreate && <Button variant="accent" icon={Plus} onClick={() => setEditing('new')}>Create event</Button>}
      />

      <div className="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Events" value={visible.length} icon={CalendarDays} />
        <StatCard label="Upcoming (approved)" value={visible.filter(isUpcoming).length} icon={CalendarCheck} tone="teal" />
        <StatCard label="Awaiting approval" value={visible.filter((e) => e.status === 'pending').length} icon={Hourglass} tone="warning" />
        <StatCard label={isStudent ? 'My registrations' : 'Total registrations'} value={isStudent ? myRegIds.size : regs.filter((r) => visible.some((e) => e.id === r.eventId)).length} icon={Users} />
      </div>

      <DataTable
        rows={rows}
        rowKey={(e) => e.id}
        loading={loading}
        columns={columns}
        searchText={(e) => `${e.title} ${e.venue} ${e.organizerName} ${e.department}`}
        searchPlaceholder="Search by title, venue, organizer or department"
        emptyTitle="No events found"
        emptyHint={canCreate ? 'Use “Create event” to propose one.' : 'Try changing the search or filters.'}
        toolbar={<>
          <select className={inputCls} value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Filter by category">
            <option value="">All categories</option>
            {EVENT_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select>
          <select className={inputCls} value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter by status">
            <option value="">All statuses</option>
            {['pending', 'approved', 'rejected', 'completed'].map((s) => <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>)}
          </select>
        </>}
      />

      {editing && (
        <Modal title={editing === 'new' ? 'Create event' : 'Edit event'} onClose={() => setEditing(null)} size="lg">
          <EventForm initial={editing === 'new' ? undefined : editing} user={user} bookings={bookings} onSubmit={save} onCancel={() => setEditing(null)} />
        </Modal>
      )}

      {deleting && (
        <ConfirmDialog
          danger
          title="Delete event?"
          message={`Delete “${deleting.title}” and its registrations? This cannot be undone.`}
          confirmLabel="Delete"
          onCancel={() => setDeleting(null)}
          onConfirm={async () => { await run(() => deleteEvent(deleting.id, user), () => 'Event deleted'); setDeleting(null); }}
        />
      )}
    </>
  );
}
