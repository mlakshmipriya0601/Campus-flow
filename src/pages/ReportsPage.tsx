import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { useUser } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useCollection } from '../hooks/useCollection';
import { complaintsApi, eventsApi, gateLogsApi, gatePassesApi, hallBookingsApi, latecomersApi, registrationsApi } from '../services';
import { COMPLAINT_STATUS_LABELS, PRIORITIES, complaintCode } from '../utils/complaints';
import { DataTable } from '../components/ui/DataTable';
import { StatusBadge } from '../components/ui/ui';
import { prettyDate } from '../utils/date';
import { reportsApi } from '../services/reports';
import { downloadCsv } from '../utils/csv';
import { todayStr } from '../utils/date';
import { Button, Card, CardHeader, DemoNote, PageHeader, StatCard } from '../components/ui/ui';
import { CalendarDays, Clock, CreditCard, Users } from 'lucide-react';

export default function ReportsPage() {
  const user = useUser();
  const toast = useToast();
  const dept = user.role === 'hod' ? user.department : undefined;
  const { items: lates } = useCollection(latecomersApi);
  const { items: halls } = useCollection(hallBookingsApi);
  const [summary, setSummary] = useState<Awaited<ReturnType<typeof reportsApi.latecomerSummary>> | null>(null);
  const [hallCounts, setHallCounts] = useState<Record<string, number>>({});
  const { items: passes } = useCollection(gatePassesApi);
  const { items: gateLogs } = useCollection(gateLogsApi);
  const [gate, setGate] = useState<Awaited<ReturnType<typeof reportsApi.gatePassSummary>> | null>(null);

  const { items: evts } = useCollection(eventsApi);
  const { items: evRegs } = useCollection(registrationsApi);
  const [ev, setEv] = useState<Awaited<ReturnType<typeof reportsApi.eventSummary>> | null>(null);

  useEffect(() => {
    reportsApi.latecomerSummary(dept).then(setSummary);
    reportsApi.hallSummary().then(setHallCounts);
    reportsApi.gatePassSummary(dept).then(setGate);
    reportsApi.eventSummary(dept).then(setEv);
  }, [dept, lates, halls, passes, gateLogs, evts, evRegs]);

  const { items: complaints } = useCollection(complaintsApi);
  const [cm, setCm] = useState<Awaited<ReturnType<typeof reportsApi.complaintSummary>> | null>(null);
  useEffect(() => {
    reportsApi.complaintSummary(dept).then(setCm);
  }, [dept, complaints]);

  const exportComplaints = () => {
    downloadCsv(`complaint-report-${todayStr()}.csv`, [
      ['ID', 'Title', 'Category', 'Department', 'Location', 'Priority', 'Status', 'Submitted by', 'Assigned to', 'Submitted', 'Last updated', 'Resolution'],
      ...complaints.filter((c) => !dept || c.department === dept).map((c) => [
        complaintCode(c), c.title, c.category, c.department, c.location ?? '', c.priority, COMPLAINT_STATUS_LABELS[c.status],
        c.raisedByName, c.assignedToName ?? '', c.createdAt, c.updatedAt ?? c.createdAt, c.resolution ?? '',
      ]),
    ]);
    toast.success('Complaint report downloaded');
  };

  const exportEvents = () => {
    downloadCsv(`event-report-${todayStr()}.csv`, [
      ['Event', 'Category', 'Department', 'Date', 'Venue', 'Organizer', 'Status', 'Capacity', 'Registrations', 'Attended', 'Certificates', 'Feedback count', 'Average rating'],
      ...(ev?.rows ?? []).map((r) => [
        r.event.title, r.event.category, r.event.department, r.event.date, r.event.venue, r.event.organizerName, r.event.status,
        r.event.capacity, r.registrations, r.attended, r.certificates, r.feedbackCount, r.avgRating === null ? '' : r.avgRating.toFixed(1),
      ]),
    ]);
    toast.success('Event report downloaded');
  };

  const exportGate = () => {
    downloadCsv(`gate-pass-report-${todayStr()}.csv`, [
      ['Pass', 'Student', 'Student ID', 'Department', 'Reason', 'Expected exit', 'Expected return', 'Actual exit', 'Actual return', 'Status', 'Remarks'],
      ...passes.filter((p) => !dept || p.department === dept).map((p) => [
        p.qrCode, p.studentName, p.rollNo, p.department, p.reason, p.expectedExit, p.expectedReturn,
        p.actualExit ?? '', p.actualReturn ?? '', p.status, p.remarks ?? '',
      ]),
    ]);
    toast.success('Gate pass report downloaded');
  };

  const exportLates = () => {
    const rows = lates.filter((l) => !dept || l.department === dept);
    downloadCsv(`latecomer-report-${todayStr()}.csv`, [
      ['Date', 'Time', 'Student', 'Student ID', 'Department', 'ID collected', 'ID returned'],
      ...rows.map((l) => [l.date, l.arrivalTime, l.studentName, l.studentId, l.department, l.idCollected ? 'Yes' : 'No', l.idReturned ? 'Yes' : 'No']),
    ]);
    toast.success('Latecomer report downloaded');
  };

  const exportHalls = () => {
    downloadCsv(`hall-booking-report-${todayStr()}.csv`, [
      ['Hall', 'Date', 'Start', 'End', 'Purpose', 'Requested by', 'Department', 'Status'],
      ...halls.map((b) => [b.hallName, b.date, b.startTime, b.endTime, b.purpose, b.requestedByName, b.department, b.status]),
    ]);
    toast.success('Hall booking report downloaded');
  };

  return (
    <>
      <PageHeader title="Reports" subtitle={dept ? `${dept} department reports` : 'Campus-wide reports'} />
      <DemoNote>Reports are generated in your browser from demo data and downloaded as CSV. Reports cover latecomers, gate passes, events, complaints and hall bookings.</DemoNote>

      <h2 className="mb-2 text-sm font-semibold text-navy">Latecomers</h2>
      <div className="mb-3 grid gap-4 sm:grid-cols-3">
        <StatCard label="Total records" value={summary?.total ?? 0} icon={Users} />
        <StatCard label="Today" value={summary?.today ?? 0} icon={Clock} tone="teal" />
        <StatCard label="IDs held by office" value={summary?.idPending ?? 0} icon={CreditCard} tone="warning" />
      </div>
      <Card className="mb-6">
        <CardHeader title="Department-wise totals" action={<Button size="sm" variant="outline" icon={Download} onClick={exportLates}>Download CSV</Button>} />
        <ul className="divide-y divide-line">
          {Object.entries(summary?.byDept ?? {}).map(([d, n]) => (
            <li key={d} className="flex justify-between px-4 py-2.5 text-sm"><span>{d}</span><strong className="text-navy">{n}</strong></li>
          ))}
          {summary && Object.keys(summary.byDept).length === 0 && <li className="px-4 py-3 text-sm text-slate-500">No data</li>}
        </ul>
      </Card>

      <h2 className="mb-2 text-sm font-semibold text-navy">Gate passes</h2>
      <Card className="mb-6">
        <CardHeader title="Passes by status" action={<Button size="sm" variant="outline" icon={Download} onClick={exportGate}>Download CSV</Button>} />
        <div className="grid gap-4 p-4 sm:grid-cols-4">
          <StatCard label="Total passes" value={gate?.total ?? 0} icon={Users} />
          {(['pending', 'approved', 'rejected', 'exited', 'returned', 'cancelled'] as const).map((s) => (
            <StatCard key={s} label={s.charAt(0).toUpperCase() + s.slice(1)} value={gate?.byStatus[s] ?? 0} icon={CalendarDays} tone={s === 'approved' || s === 'returned' ? 'success' : s === 'rejected' ? 'danger' : s === 'pending' ? 'warning' : 'navy'} />
          ))}
          <StatCard label="Exits today" value={gate?.exitsToday ?? 0} icon={Clock} tone="teal" />
          <StatCard label="Returns today" value={gate?.returnsToday ?? 0} icon={Clock} tone="teal" />
        </div>
        <p className="border-t border-line px-4 py-2.5 text-xs text-slate-500">
          QR verification attempts — valid: {gate?.verifications.valid ?? 0}, invalid: {gate?.verifications.invalid ?? 0}, expired: {gate?.verifications.expired ?? 0}, already used: {gate?.verifications.used ?? 0}
        </p>
      </Card>

      <h2 className="mb-2 text-sm font-semibold text-navy">College events</h2>
      <Card className="mb-3">
        <CardHeader title="Events summary" action={<Button size="sm" variant="outline" icon={Download} onClick={exportEvents}>Download CSV</Button>} />
        <div className="grid gap-4 p-4 sm:grid-cols-4">
          <StatCard label="Events" value={ev?.total ?? 0} icon={CalendarDays} />
          <StatCard label="Registrations" value={ev?.registrations ?? 0} icon={Users} tone="teal" />
          <StatCard label="Attended" value={ev?.attended ?? 0} icon={Users} tone="success" />
          <StatCard label="Certificates issued" value={ev?.certificates ?? 0} icon={CalendarDays} tone="navy" />
        </div>
        <p className="border-t border-line px-4 py-2.5 text-xs text-slate-500">
          Pending: {ev?.byStatus.pending ?? 0} · Approved: {ev?.byStatus.approved ?? 0} · Rejected: {ev?.byStatus.rejected ?? 0} · Completed: {ev?.byStatus.completed ?? 0}
          {' · '}Average feedback: {ev?.avgRating != null ? `${ev.avgRating.toFixed(1)} / 5` : 'no feedback yet'}
        </p>
      </Card>
      <div className="mb-6">
        <DataTable
          rows={ev?.rows ?? []}
          rowKey={(r) => r.event.id}
          pageSize={5}
          searchText={(r) => `${r.event.title} ${r.event.department} ${r.event.venue}`}
          searchPlaceholder="Search events"
          emptyTitle="No events"
          columns={[
            { key: 't', header: 'Event', cell: (r) => <div><p className="font-medium">{r.event.title}</p><p className="text-xs text-slate-500">{r.event.department} · {prettyDate(r.event.date)}</p></div> },
            { key: 's', header: 'Status', cell: (r) => <StatusBadge status={r.event.status} /> },
            { key: 'r', header: 'Registered', cell: (r) => `${r.registrations} / ${r.event.capacity}` },
            { key: 'a', header: 'Attended', cell: (r) => r.attended },
            { key: 'c', header: 'Certificates', cell: (r) => r.certificates },
            { key: 'f', header: 'Avg. rating', cell: (r) => (r.avgRating === null ? '—' : r.avgRating.toFixed(1)) },
          ]}
        />
      </div>

      <h2 className="mb-2 text-sm font-semibold text-navy">Complaints</h2>
      <Card className="mb-3">
        <CardHeader title="Complaints summary" action={<Button size="sm" variant="outline" icon={Download} onClick={exportComplaints}>Download CSV</Button>} />
        <div className="grid gap-4 p-4 sm:grid-cols-3 xl:grid-cols-6">
          <StatCard label="Total" value={cm?.total ?? 0} icon={Users} />
          <StatCard label="Pending" value={cm?.pending ?? 0} icon={Clock} tone="warning" hint="Submitted, under review, assigned" />
          <StatCard label="In progress" value={cm?.inProgress ?? 0} icon={Clock} tone="teal" />
          <StatCard label="Resolved" value={cm?.resolved ?? 0} icon={CalendarDays} tone="success" hint="Awaiting review" />
          <StatCard label="Closed" value={cm?.closed ?? 0} icon={CalendarDays} tone="navy" />
          <StatCard label="Rejected" value={cm?.rejected ?? 0} icon={CalendarDays} tone="danger" />
        </div>
      </Card>
      <div className="mb-3 grid gap-4 md:grid-cols-3">
        {([
          ['Department-wise', cm?.byDepartment ?? {}],
          ['Category-wise', cm?.byCategory ?? {}],
          ['Priority-wise', Object.fromEntries(PRIORITIES.map((p) => [p.charAt(0).toUpperCase() + p.slice(1), cm?.byPriority[p] ?? 0]))],
        ] as [string, Record<string, number>][]).map(([title, data]) => (
          <Card key={title}>
            <CardHeader title={title} />
            <ul className="divide-y divide-line">
              {Object.entries(data).map(([k, n]) => (
                <li key={k} className="flex justify-between px-4 py-2 text-sm"><span>{k}</span><strong className="text-navy">{n}</strong></li>
              ))}
              {Object.keys(data).length === 0 && <li className="px-4 py-3 text-sm text-slate-500">No data</li>}
            </ul>
          </Card>
        ))}
      </div>
      <div className="mb-6">
        <DataTable
          rows={cm?.staff ?? []}
          rowKey={(s) => s.id}
          pageSize={5}
          emptyTitle="No maintenance staff"
          columns={[
            { key: 'n', header: 'Maintenance staff', cell: (s) => <span className="font-medium">{s.name}{!s.active && <span className="ml-1 text-xs text-slate-400">(inactive)</span>}</span> },
            { key: 'a', header: 'Assigned', cell: (s) => s.assigned },
            { key: 'w', header: 'Working on', cell: (s) => s.working },
            { key: 'r', header: 'Awaiting review', cell: (s) => s.awaitingReview },
            { key: 'c', header: 'Closed', cell: (s) => s.completed },
          ]}
        />
      </div>

      {!dept && (
        <>
          <h2 className="mb-2 text-sm font-semibold text-navy">Hall bookings</h2>
          <Card>
            <CardHeader title="Bookings by status" action={<Button size="sm" variant="outline" icon={Download} onClick={exportHalls}>Download CSV</Button>} />
            <div className="grid gap-4 p-4 sm:grid-cols-4">
              {['pending', 'approved', 'rejected', 'cancelled'].map((s) => (
                <StatCard key={s} label={s.charAt(0).toUpperCase() + s.slice(1)} value={hallCounts[s] ?? 0} icon={CalendarDays} tone={s === 'approved' ? 'success' : s === 'pending' ? 'warning' : 'navy'} />
              ))}
            </div>
          </Card>
        </>
      )}
    </>
  );
}
