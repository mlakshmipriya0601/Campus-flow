import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, Eye, Hourglass, ListChecks, Plus, Wrench } from 'lucide-react';
import { useUser } from '../context/AuthContext';
import { useCollection } from '../hooks/useCollection';
import { useComplaintAction } from '../hooks/useComplaintAction';
import { complaintsApi } from '../services';
import { submitComplaint, type ComplaintInput } from '../services/complaints';
import { can } from '../utils/permissions';
import {
  COMPLAINT_STATUSES, COMPLAINT_STATUS_LABELS, PRIORITIES, canSeeComplaint, complaintCode, isPending,
} from '../utils/complaints';
import { COMPLAINT_CATEGORIES, DEPARTMENTS } from '../data/constants';
import { prettyDateTime } from '../utils/date';
import type { Complaint } from '../types';
import { Button, PageHeader, StatCard, StatusBadge, inputCls } from '../components/ui/ui';
import { DataTable, type Column } from '../components/ui/DataTable';
import { Modal } from '../components/ui/Modal';
import { ComplaintForm } from '../components/complaints/ComplaintForm';
import { ComplaintStatusBadge } from '../components/complaints/ComplaintStatusBadge';

export default function ComplaintsPage() {
  const user = useUser();
  const run = useComplaintAction();
  const { items, loading } = useCollection(complaintsApi);
  const canCreate = can(user.role, 'complaint.create');
  const isMaintenance = can(user.role, 'complaint.work');
  const isReviewer = can(user.role, 'complaint.review');

  const [status, setStatus] = useState('');
  const [priority, setPriority] = useState('');
  const [category, setCategory] = useState('');
  const [department, setDepartment] = useState('');
  const [creating, setCreating] = useState(false);

  const visible = useMemo(() => items.filter((c) => canSeeComplaint(user, c)), [items, user]);
  const rows = useMemo(
    () =>
      visible
        .filter((c) => !status || c.status === status)
        .filter((c) => !priority || c.priority === priority)
        .filter((c) => !category || c.category === category)
        .filter((c) => !department || c.department === department)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [visible, status, priority, category, department],
  );

  const save = async (data: ComplaintInput) => {
    const ok = await run(() => submitComplaint(user, data), 'Complaint submitted');
    if (ok) setCreating(false);
  };

  const columns: Column<Complaint>[] = [
    { key: 'id', header: 'ID', cell: (c) => <span className="font-mono text-xs font-semibold">{complaintCode(c)}</span> },
    {
      key: 'title', header: 'Complaint',
      cell: (c) => (
        <div>
          <Link to={`/complaints/${c.id}`} className="font-medium text-navy hover:text-teal">{c.title}</Link>
          <p className="text-xs text-slate-500">{c.category}{c.location ? ` · ${c.location}` : ''}</p>
        </div>
      ),
    },
    { key: 'dept', header: 'Department', cell: (c) => c.department },
    { key: 'pri', header: 'Priority', cell: (c) => <StatusBadge status={c.priority} /> },
    { key: 'st', header: 'Status', cell: (c) => <ComplaintStatusBadge status={c.status} /> },
    ...(!isMaintenance ? [{ key: 'as', header: 'Assigned to', cell: (c: Complaint) => c.assignedToName ?? <span className="text-slate-400">Unassigned</span> }] : []),
    ...(!canCreate ? [{ key: 'by', header: 'Submitted by', cell: (c: Complaint) => c.raisedByName }] : []),
    { key: 'when', header: 'Submitted', cell: (c) => <span className="whitespace-nowrap text-xs">{prettyDateTime(c.createdAt)}</span> },
    { key: 'act', header: '', cell: (c) => <Link to={`/complaints/${c.id}`} aria-label={`View ${c.title}`} className="inline-flex rounded-md p-1.5 hover:bg-slate-100"><Eye className="h-4 w-4" /></Link> },
  ];

  const subtitle = canCreate ? 'Report problems and track their progress'
    : isMaintenance ? 'Complaints assigned to you'
    : user.role === 'hod' ? `Complaints for the ${user.department} department`
    : 'Review, assign and monitor complaints';

  return (
    <>
      <PageHeader
        title="Complaint Management"
        subtitle={subtitle}
        actions={canCreate && <Button variant="accent" icon={Plus} onClick={() => setCreating(true)}>Register complaint</Button>}
      />

      <div className="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total complaints" value={visible.length} icon={ListChecks} />
        <StatCard label={isMaintenance ? 'Waiting to start' : 'Pending (not yet in progress)'} value={visible.filter((c) => isPending(c.status)).length} icon={Hourglass} tone="warning" />
        <StatCard label="In progress" value={visible.filter((c) => c.status === 'in_progress').length} icon={Wrench} tone="teal" />
        <StatCard label={isReviewer ? 'Awaiting resolution review' : 'Resolved (awaiting review)'} value={visible.filter((c) => c.status === 'resolved').length} icon={AlertCircle} tone="success" />
      </div>

      <DataTable
        rows={rows}
        rowKey={(c) => c.id}
        loading={loading}
        columns={columns}
        searchText={(c) => `${complaintCode(c)} ${c.title} ${c.location ?? ''} ${c.raisedByName} ${c.assignedToName ?? ''}`}
        searchPlaceholder="Search by ID, title, location or person"
        emptyTitle="No complaints found"
        emptyHint={canCreate ? 'Use “Register complaint” to report a problem.' : isMaintenance ? 'Complaints assigned to you will appear here.' : 'Try changing the search or filters.'}
        toolbar={<>
          <select className={inputCls} value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter by status">
            <option value="">All statuses</option>
            {COMPLAINT_STATUSES.map((s) => <option key={s} value={s}>{COMPLAINT_STATUS_LABELS[s]}</option>)}
          </select>
          <select className={inputCls} value={priority} onChange={(e) => setPriority(e.target.value)} aria-label="Filter by priority">
            <option value="">All priorities</option>
            {PRIORITIES.map((p) => <option key={p} value={p}>{p.charAt(0).toUpperCase() + p.slice(1)}</option>)}
          </select>
          <select className={inputCls} value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Filter by category">
            <option value="">All categories</option>
            {COMPLAINT_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select>
          {(user.role === 'super_admin' || user.role === 'campus_admin') && (
            <select className={inputCls} value={department} onChange={(e) => setDepartment(e.target.value)} aria-label="Filter by department">
              <option value="">All departments</option>
              {DEPARTMENTS.map((d) => <option key={d}>{d}</option>)}
            </select>
          )}
        </>}
      />

      {creating && (
        <Modal title="Register complaint" onClose={() => setCreating(false)} size="lg">
          <ComplaintForm user={user} onSubmit={save} onCancel={() => setCreating(false)} />
        </Modal>
      )}
    </>
  );
}
