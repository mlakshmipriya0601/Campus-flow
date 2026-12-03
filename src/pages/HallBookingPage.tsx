import { useMemo, useState } from 'react';
import { Ban, Check, Plus, X } from 'lucide-react';
import { useUser } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useCollection } from '../hooks/useCollection';
import { hallBookingsApi, notify } from '../services';
import { can } from '../utils/permissions';
import { findConflict } from '../utils/booking';
import { HALLS } from '../data/constants';
import { isoNow, prettyDate, todayStr } from '../utils/date';
import type { HallBooking } from '../types';
import { Button, Field, PageHeader, StatusBadge, inputCls } from '../components/ui/ui';
import { DataTable, type Column } from '../components/ui/DataTable';
import { ConfirmDialog, Modal } from '../components/ui/Modal';
import { BookingForm, type BookingFormData } from '../components/halls/BookingForm';

export default function HallBookingPage() {
  const user = useUser();
  const toast = useToast();
  const { items, loading } = useCollection(hallBookingsApi);
  const canRequest = can(user.role, 'hall.request');
  const canApprove = can(user.role, 'hall.approve');

  const [status, setStatus] = useState('');
  const [hall, setHall] = useState('');
  const [creating, setCreating] = useState(false);
  const [rejecting, setRejecting] = useState<HallBooking | null>(null);
  const [reason, setReason] = useState('');
  const [cancelling, setCancelling] = useState<HallBooking | null>(null);

  // Visibility: admins see all, HOD sees department, others see only their own requests.
  const visible = useMemo(() => {
    if (user.role === 'super_admin' || user.role === 'campus_admin') return items;
    if (user.role === 'hod') return items.filter((b) => b.department === user.department || b.requestedBy === user.id);
    return items.filter((b) => b.requestedBy === user.id);
  }, [items, user]);

  const filtered = useMemo(
    () =>
      visible
        .filter((b) => !status || b.status === status)
        .filter((b) => !hall || b.hallId === hall)
        .sort((a, b) => (b.date + b.startTime).localeCompare(a.date + a.startTime)),
    [visible, status, hall],
  );

  const request = async (d: BookingFormData) => {
    const h = HALLS.find((x) => x.id === d.hallId)!;
    if (findConflict(items, d.hallId, d.date, d.startTime, d.endTime)) {
      toast.error('That time is no longer available.');
      return;
    }
    await hallBookingsApi.create({
      ...d, hallName: h.name, requestedBy: user.id, requestedByName: user.name,
      department: user.department, status: 'pending', createdAt: isoNow(),
    });
    await notify({ role: 'campus_admin' }, 'New hall booking request', `${user.name} requested ${h.name} on ${prettyDate(d.date)} (${d.startTime}–${d.endTime}).`);
    await notify({ userId: user.id }, 'Hall booking submitted', `Your request for ${h.name} on ${prettyDate(d.date)} is awaiting approval.`);
    toast.success('Booking request submitted');
    setCreating(false);
  };

  const approve = async (b: HallBooking) => {
    // Availability is re-checked at approval time so two overlapping bookings can never both be confirmed.
    const clash = findConflict(items, b.hallId, b.date, b.startTime, b.endTime, b.id);
    if (clash) {
      toast.error(`Cannot approve: ${b.hallName} is already confirmed ${clash.startTime}–${clash.endTime} on ${prettyDate(b.date)}. Reject this request or ask for another slot.`);
      return;
    }
    await hallBookingsApi.update(b.id, { status: 'approved', remarks: undefined });
    await notify({ userId: b.requestedBy }, 'Hall booking confirmed', `${b.hallName} on ${prettyDate(b.date)} (${b.startTime}–${b.endTime}) is confirmed.`);
    toast.success('Booking approved and confirmed');
  };

  const reject = async () => {
    if (!rejecting) return;
    if (reason.trim().length < 3) { toast.error('Please enter a reason for rejection'); return; }
    await hallBookingsApi.update(rejecting.id, { status: 'rejected', remarks: reason.trim() });
    await notify({ userId: rejecting.requestedBy }, 'Hall booking rejected', `${rejecting.hallName} on ${prettyDate(rejecting.date)} was rejected: ${reason.trim()}`);
    toast.success('Booking rejected');
    setRejecting(null);
    setReason('');
  };

  const cancel = async () => {
    if (!cancelling) return;
    await hallBookingsApi.update(cancelling.id, { status: 'cancelled' });
    if (cancelling.requestedBy !== user.id) {
      await notify({ userId: cancelling.requestedBy }, 'Hall booking cancelled', `${cancelling.hallName} on ${prettyDate(cancelling.date)} was cancelled by ${user.name}.`);
    } else {
      await notify({ role: 'campus_admin' }, 'Hall booking cancelled', `${user.name} cancelled ${cancelling.hallName} on ${prettyDate(cancelling.date)}.`);
    }
    toast.success('Booking cancelled');
    setCancelling(null);
  };

  const columns: Column<HallBooking>[] = [
    { key: 'hall', header: 'Hall', cell: (b) => <span className="font-medium">{b.hallName}</span> },
    { key: 'when', header: 'Date & time', cell: (b) => `${prettyDate(b.date)} · ${b.startTime}–${b.endTime}` },
    { key: 'purpose', header: 'Purpose', cell: (b) => <div><p>{b.purpose}</p>{b.remarks && <p className="text-xs text-danger">Reason: {b.remarks}</p>}</div> },
    { key: 'by', header: 'Requested by', cell: (b) => <div><p>{b.requestedByName}</p><p className="text-xs text-slate-500">{b.department}</p></div> },
    { key: 'status', header: 'Status', cell: (b) => <StatusBadge status={b.status} /> },
    {
      key: 'actions', header: 'Actions',
      cell: (b) => {
        const mine = b.requestedBy === user.id;
        const open = b.status === 'pending' || b.status === 'approved';
        const isPast = b.date < todayStr() && b.status === 'approved';
        return (
          <div className="flex flex-wrap gap-1">
            {canApprove && b.status === 'pending' && (
              <>
                <Button size="sm" variant="success" icon={Check} onClick={() => approve(b)}>Approve</Button>
                <Button size="sm" variant="outline" icon={X} onClick={() => setRejecting(b)}>Reject</Button>
              </>
            )}
            {(canApprove || mine) && open && !isPast && (
              <Button size="sm" variant="ghost" icon={Ban} onClick={() => setCancelling(b)}>Cancel</Button>
            )}
          </div>
        );
      },
    },
  ];

  return (
    <>
      <PageHeader
        title="Hall Booking"
        subtitle={canApprove ? 'Review requests, confirm bookings and manage the hall calendar' : 'Request halls and track your booking status'}
        actions={canRequest && <Button variant="accent" icon={Plus} onClick={() => setCreating(true)}>New booking request</Button>}
      />

      <DataTable
        rows={filtered}
        rowKey={(b) => b.id}
        loading={loading}
        columns={columns}
        searchText={(b) => `${b.hallName} ${b.purpose} ${b.requestedByName}`}
        searchPlaceholder="Search by hall, purpose or requester"
        emptyTitle="No bookings found"
        emptyHint={canRequest ? 'Use “New booking request” to book a hall.' : 'Try changing the filters.'}
        toolbar={<>
          <select className={inputCls} value={hall} onChange={(e) => setHall(e.target.value)} aria-label="Filter by hall">
            <option value="">All halls</option>
            {HALLS.map((h) => <option key={h.id} value={h.id}>{h.name}</option>)}
          </select>
          <select className={inputCls} value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter by status">
            <option value="">All statuses</option>
            <option value="pending">Pending</option><option value="approved">Approved</option>
            <option value="rejected">Rejected</option><option value="cancelled">Cancelled</option>
          </select>
        </>}
      />

      {creating && (
        <Modal title="New hall booking request" onClose={() => setCreating(false)} size="lg">
          <BookingForm bookings={items} onSubmit={request} onCancel={() => setCreating(false)} />
        </Modal>
      )}

      {rejecting && (
        <Modal title="Reject booking request" onClose={() => { setRejecting(null); setReason(''); }}>
          <p className="mb-3 text-sm">{rejecting.hallName} · {prettyDate(rejecting.date)} · {rejecting.startTime}–{rejecting.endTime}</p>
          <Field label="Reason for rejection">
            <textarea className={inputCls} rows={3} value={reason} onChange={(e) => setReason(e.target.value)} />
          </Field>
          <div className="mt-4 flex justify-end gap-2">
            <Button variant="outline" onClick={() => { setRejecting(null); setReason(''); }}>Back</Button>
            <Button variant="danger" onClick={reject}>Reject request</Button>
          </div>
        </Modal>
      )}

      {cancelling && (
        <ConfirmDialog
          danger
          title="Cancel booking?"
          message={`Cancel the booking for ${cancelling.hallName} on ${prettyDate(cancelling.date)} (${cancelling.startTime}–${cancelling.endTime})? The slot will become available again.`}
          confirmLabel="Cancel booking"
          onCancel={() => setCancelling(null)}
          onConfirm={cancel}
        />
      )}
    </>
  );
}
