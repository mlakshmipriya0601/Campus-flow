import { useMemo, type ReactNode } from 'react';
import {
  AlertCircle, Building2, CalendarDays, CheckCircle2, ClipboardList, Clock, DoorOpen, GraduationCap,
  LogIn, LogOut, MessageSquareWarning, Users, UserCheck, Wrench, BookOpenCheck, Hourglass,
} from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useUser } from '../../context/AuthContext';
import { useCollection } from '../../hooks/useCollection';
import { useMyNotifications } from '../../hooks/useMyNotifications';
import {
  complaintsApi, eventsApi, gatePassesApi, hallBookingsApi, latecomersApi, onDutyApi,
  registrationsApi, usersApi,
} from '../../services';
import { DEPARTMENTS } from '../../data/constants';
import { ROLE_LABELS } from '../../types';
import { Card, CardHeader, PageHeader, RecentList, StatCard, StatusBadge } from '../../components/ui/ui';
import { ComplaintStatusBadge } from '../../components/complaints/ComplaintStatusBadge';
import { offsetDate, prettyDate, prettyDateTime, todayStr } from '../../utils/date';

function useData() {
  return {
    users: useCollection(usersApi).items,
    lates: useCollection(latecomersApi).items,
    halls: useCollection(hallBookingsApi).items,
    passes: useCollection(gatePassesApi).items,
    onDuty: useCollection(onDutyApi).items,
    events: useCollection(eventsApi).items,
    regs: useCollection(registrationsApi).items,
    complaints: useCollection(complaintsApi).items,
  };
}

const ChartBox = ({ title, data, xKey = 'name' }: { title: string; data: Record<string, string | number>[]; xKey?: string }) => (
  <Card>
    <CardHeader title={title} />
    <div className="h-64 p-3">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
          <XAxis dataKey={xKey} tick={{ fontSize: 11 }} />
          <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
          <Tooltip />
          <Bar dataKey="count" fill="#0D9488" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  </Card>
);

const Grid = ({ children }: { children: ReactNode }) => (
  <div className="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{children}</div>
);

const Notifications = () => {
  const { notifications } = useMyNotifications();
  return (
    <Card>
      <CardHeader title="Recent notifications" />
      <RecentList
        empty="No notifications yet"
        items={notifications.slice(0, 5).map((n) => ({ id: n.id, title: n.title, meta: `${n.message} · ${prettyDateTime(n.createdAt)}` }))}
      />
    </Card>
  );
};

const lastSevenDays = (dates: string[]) =>
  Array.from({ length: 7 }, (_, i) => {
    const d = offsetDate(i - 6);
    return { name: d.slice(5), count: dates.filter((x) => x === d).length };
  });

const byDepartment = (depts: string[]) => DEPARTMENTS.map((d) => ({ name: d.split(' ')[0], count: depts.filter((x) => x === d).length }));

/* ---------------- 1. Super Admin ---------------- */
function SuperAdminDashboard() {
  const d = useData();
  const students = d.users.filter((u) => u.role === 'student').length;
  const pending =
    d.halls.filter((h) => h.status === 'pending').length +
    d.passes.filter((p) => p.status === 'pending' || p.status === 'verified').length +
    d.events.filter((e) => e.status === 'pending').length +
    d.onDuty.filter((o) => o.status === 'pending').length;
  const roleRows = (Object.keys(ROLE_LABELS) as (keyof typeof ROLE_LABELS)[]).map((r) => ({
    id: r, title: ROLE_LABELS[r], badge: <span className="text-sm font-semibold text-navy">{d.users.filter((u) => u.role === r).length}</span>,
  }));
  return (
    <>
      <Grid>
        <StatCard label="Total users" value={d.users.length} icon={Users} to="/users" />
        <StatCard label="Total students" value={students} icon={GraduationCap} to="/users" tone="teal" />
        <StatCard label="Total staff" value={d.users.length - students} icon={UserCheck} to="/users" />
        <StatCard label="Departments" value={DEPARTMENTS.length} icon={Building2} tone="teal" />
        <StatCard label="Pending requests" value={pending} icon={Hourglass} tone="warning" to="/halls" />
        <StatCard label="Open complaints" value={d.complaints.filter((c) => c.status !== 'closed' && c.status !== 'resolved' && c.status !== 'rejected').length} icon={MessageSquareWarning} tone="danger" to="/complaints" />
      </Grid>
      <div className="grid gap-4 lg:grid-cols-2">
        <ChartBox title="Campus activity overview (records per module)" data={[
          { name: 'Latecomers', count: d.lates.length }, { name: 'Halls', count: d.halls.length },
          { name: 'Gate passes', count: d.passes.length }, { name: 'Events', count: d.events.length },
          { name: 'Complaints', count: d.complaints.length },
        ]} />
        <Card><CardHeader title="Users by role" /><RecentList empty="No users" items={roleRows} /></Card>
      </div>
    </>
  );
}

/* ---------------- 2. Campus Administrator ---------------- */
function CampusAdminDashboard() {
  const d = useData();
  const today = todayStr();
  const pendingApprovals =
    d.halls.filter((h) => h.status === 'pending').length +
    d.passes.filter((p) => p.status === 'pending' || p.status === 'verified').length +
    d.events.filter((e) => e.status === 'pending').length;
  const pendingHalls = d.halls.filter((h) => h.status === 'pending');
  return (
    <>
      <Grid>
        <StatCard label="Pending approvals" value={pendingApprovals} icon={Hourglass} tone="warning" to="/halls" />
        <StatCard label="Today's latecomers" value={d.lates.filter((l) => l.date === today).length} icon={Clock} to="/latecomers" />
        <StatCard label="Hall bookings (confirmed)" value={d.halls.filter((h) => h.status === 'approved').length} icon={Building2} tone="teal" to="/halls" />
        <StatCard label="Active gate passes" value={d.passes.filter((p) => p.status === 'approved' || p.status === 'exited').length} icon={DoorOpen} to="/gate-passes" />
        <StatCard label="Open complaints" value={d.complaints.filter((c) => c.status === 'open' || c.status === 'under_review' || c.status === 'assigned' || c.status === 'in_progress').length} icon={MessageSquareWarning} tone="danger" to="/complaints" />
        <StatCard label="Upcoming events" value={d.events.filter((e) => e.status === 'approved' && e.date >= today).length} icon={CalendarDays} tone="teal" to="/events" />
      </Grid>
      <div className="grid gap-4 lg:grid-cols-2">
        <ChartBox title="Latecomers – last 7 days" data={lastSevenDays(d.lates.map((l) => l.date))} />
        <Card>
          <CardHeader title="Hall booking requests awaiting approval" />
          <RecentList
            empty="Nothing waiting for approval"
            items={pendingHalls.map((h) => ({ id: h.id, title: `${h.hallName} · ${prettyDate(h.date)}`, meta: `${h.requestedByName} — ${h.purpose}`, badge: <StatusBadge status={h.status} /> }))}
          />
        </Card>
      </div>
    </>
  );
}

/* ---------------- 3. HOD ---------------- */
function HodDashboard() {
  const user = useUser();
  const d = useData();
  const dept = user.department;
  const deptLates = d.lates.filter((l) => l.department === dept);
  const pendingDept =
    d.halls.filter((h) => h.department === dept && h.status === 'pending').length +
    d.passes.filter((p) => p.department === dept && (p.status === 'pending' || p.status === 'verified')).length +
    d.onDuty.filter((o) => o.department === dept && o.status === 'pending').length;
  return (
    <>
      <p className="mb-4 text-sm text-slate-500">Department: <strong>{dept}</strong></p>
      <Grid>
        <StatCard label="Department students" value={d.users.filter((u) => u.role === 'student' && u.department === dept).length} icon={GraduationCap} to="/latecomers" />
        <StatCard label="Department staff" value={d.users.filter((u) => u.role !== 'student' && u.department === dept).length} icon={Users} tone="teal" />
        <StatCard label="Department latecomers" value={deptLates.length} icon={Clock} to="/latecomers" tone="warning" />
        <StatCard label="Pending departmental requests" value={pendingDept} icon={Hourglass} tone="warning" to="/halls" />
        <StatCard label="Department complaints" value={d.complaints.filter((c) => c.department === dept).length} icon={MessageSquareWarning} tone="danger" to="/complaints" />
        <StatCard label="Department events" value={d.events.filter((e) => e.department === dept).length} icon={CalendarDays} to="/events" tone="teal" />
      </Grid>
      <ChartBox title="Department latecomers – last 7 days" data={lastSevenDays(deptLates.map((l) => l.date))} />
    </>
  );
}

/* ---------------- 4. Faculty / Staff ---------------- */
function FacultyDashboard() {
  const user = useUser();
  const d = useData();
  const myHalls = d.halls.filter((h) => h.requestedBy === user.id);
  const myComplaints = d.complaints.filter((c) => c.raisedBy === user.id);
  const myEvents = d.events.filter((e) => e.organizerId === user.id);
  return (
    <>
      <Grid>
        <StatCard label="My requests (pending)" value={myHalls.filter((h) => h.status === 'pending').length} icon={ClipboardList} tone="warning" to="/halls" />
        <StatCard label="My complaints" value={myComplaints.length} icon={MessageSquareWarning} tone="danger" to="/complaints" />
        <StatCard label="My hall bookings" value={myHalls.length} icon={Building2} tone="teal" to="/halls" />
        <StatCard label="My managed events" value={myEvents.length} icon={CalendarDays} to="/events" />
      </Grid>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader title="My hall booking status" />
          <RecentList empty="No bookings yet" items={myHalls.slice(0, 5).map((h) => ({ id: h.id, title: `${h.hallName} · ${prettyDate(h.date)}`, meta: h.purpose, badge: <StatusBadge status={h.status} /> }))} />
        </Card>
        <Notifications />
      </div>
    </>
  );
}

/* ---------------- 5. Student ---------------- */
function StudentDashboard() {
  const user = useUser();
  const d = useData();
  const today = todayStr();
  const myPasses = d.passes.filter((p) => p.studentId === user.id);
  const myRegs = d.regs.filter((r) => r.userId === user.id);
  const upcoming = d.events.filter((e) => e.status === 'approved' && e.date >= today);
  return (
    <>
      <Grid>
        <StatCard label="My gate passes" value={myPasses.length} icon={DoorOpen} to="/gate-passes" />
        <StatCard label="My on-duty requests" value={d.onDuty.filter((o) => o.studentId === user.id).length} icon={ClipboardList} tone="teal" />
        <StatCard label="Registered events" value={myRegs.length} icon={BookOpenCheck} to="/events" />
        <StatCard label="Upcoming events" value={upcoming.length} icon={CalendarDays} tone="teal" to="/events" />
      </Grid>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader title="Gate pass status" />
          <RecentList empty="No gate passes yet" items={myPasses.slice(0, 5).map((p) => ({ id: p.id, title: p.reason, meta: p.expectedExit.replace('T', ' '), badge: <StatusBadge status={p.status} /> }))} />
        </Card>
        <Notifications />
      </div>
    </>
  );
}

/* ---------------- 6. Security ---------------- */
function SecurityDashboard() {
  const d = useData();
  const today = todayStr();
  const isToday = (iso?: string) => !!iso && iso.slice(0, 10) === today;
  const records = d.passes.filter((p) => p.actualExit || p.actualReturn);
  return (
    <>
      <Grid>
        <StatCard label="Approved gate passes" value={d.passes.filter((p) => p.status === 'approved').length} icon={CheckCircle2} to="/gate-passes" tone="success" />
        <StatCard label="Today's exits" value={d.passes.filter((p) => isToday(p.actualExit)).length} icon={LogOut} to="/gate-passes" tone="warning" />
        <StatCard label="Today's returns" value={d.passes.filter((p) => isToday(p.actualReturn)).length} icon={LogIn} to="/gate-passes" tone="teal" />
      </Grid>
      <Card>
        <CardHeader title="Recent verification records" />
        <RecentList empty="No records yet" items={records.slice(0, 6).map((p) => ({ id: p.id, title: `${p.studentName} (${p.rollNo})`, meta: p.reason, badge: <StatusBadge status={p.status} /> }))} />
      </Card>
    </>
  );
}

/* ---------------- 7. Maintenance ---------------- */
function MaintenanceDashboard() {
  const user = useUser();
  const d = useData();
  const mine = d.complaints.filter((c) => c.assignedTo === user.id);
  return (
    <>
      <Grid>
        <StatCard label="Assigned complaints" value={mine.length} icon={Wrench} to="/complaints" />
        <StatCard label="Pending complaints" value={mine.filter((c) => c.status === 'assigned').length} icon={AlertCircle} tone="warning" to="/complaints" />
        <StatCard label="In-progress complaints" value={mine.filter((c) => c.status === 'in_progress').length} icon={Hourglass} tone="teal" to="/complaints" />
        <StatCard label="Resolved complaints" value={mine.filter((c) => c.status === 'resolved' || c.status === 'closed').length} icon={CheckCircle2} tone="success" to="/complaints" />
      </Grid>
      <Card>
        <CardHeader title="My assigned complaints" />
        <RecentList empty="No complaints assigned" items={mine.slice(0, 6).map((c) => ({ id: c.id, title: c.title, meta: `${c.category} · ${c.department}`, badge: <ComplaintStatusBadge status={c.status} /> }))} />
      </Card>
    </>
  );
}

/* ---------------- 8. Event Coordinator ---------------- */
function EventCoordinatorDashboard() {
  const d = useData();
  const today = todayStr();
  const mine = d.events; // coordinators manage every campus event, not only ones they created
  const myRegs = d.regs.filter((r) => mine.some((e) => e.id === r.eventId));
  const upcoming = mine.filter((e) => e.status === 'approved' && e.date >= today);
  return (
    <>
      <Grid>
        <StatCard label="Total events" value={mine.length} icon={CalendarDays} to="/events" />
        <StatCard label="Pending event approvals" value={mine.filter((e) => e.status === 'pending').length} icon={Hourglass} tone="warning" to="/events" />
        <StatCard label="Registrations" value={myRegs.length} icon={ClipboardList} tone="teal" to="/events" />
        <StatCard label="Attendance recorded" value={myRegs.filter((r) => r.attended).length} icon={UserCheck} tone="success" to="/events" />
        <StatCard label="Upcoming events" value={upcoming.length} icon={CalendarDays} tone="teal" to="/events" />
      </Grid>
      <Card>
        <CardHeader title="Upcoming events" />
        <RecentList empty="No upcoming events" items={upcoming.map((e) => ({ id: e.id, title: e.title, meta: `${prettyDate(e.date)} · ${e.venue}`, badge: <StatusBadge status={e.status} /> }))} />
      </Card>
    </>
  );
}

export default function DashboardPage() {
  const user = useUser();
  const view = useMemo(() => {
    switch (user.role) {
      case 'super_admin': return <SuperAdminDashboard />;
      case 'campus_admin': return <CampusAdminDashboard />;
      case 'hod': return <HodDashboard />;
      case 'faculty': return <FacultyDashboard />;
      case 'student': return <StudentDashboard />;
      case 'security': return <SecurityDashboard />;
      case 'maintenance': return <MaintenanceDashboard />;
      case 'event_coordinator': return <EventCoordinatorDashboard />;
    }
  }, [user.role]);

  return (
    <>
      <PageHeader title={`${ROLE_LABELS[user.role]} Dashboard`} subtitle={`Welcome, ${user.name}. All figures below come from demo data.`} />
      {view}
    </>
  );
}
