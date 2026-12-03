import { useMemo, useState } from 'react';
import { AlertTriangle, Clock, CreditCard, Download, Pencil, Plus, Trash2, Undo2, Users } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useUser } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useCollection } from '../hooks/useCollection';
import { useSettings } from '../hooks/useSettings';
import { latecomersApi, usersApi } from '../services';
import { can } from '../utils/permissions';
import { DEPARTMENTS } from '../data/constants';
import { downloadCsv } from '../utils/csv';
import { offsetDate, prettyDate, todayStr } from '../utils/date';
import type { Latecomer } from '../types';
import { Badge, Button, Card, CardHeader, PageHeader, StatCard, inputCls } from '../components/ui/ui';
import { DataTable, type Column } from '../components/ui/DataTable';
import { ConfirmDialog, Modal } from '../components/ui/Modal';
import { LatecomerForm } from '../components/latecomers/LatecomerForm';

export default function LatecomersPage() {
  const user = useUser();
  const toast = useToast();
  const settings = useSettings();
  const { items, loading } = useCollection(latecomersApi);
  const { items: users } = useCollection(usersApi);
  const canWrite = can(user.role, 'latecomer.write');

  const [dept, setDept] = useState('');
  const [idFilter, setIdFilter] = useState('');
  const [editing, setEditing] = useState<Latecomer | 'new' | null>(null);
  const [deleting, setDeleting] = useState<Latecomer | null>(null);

  // HOD only sees their own department.
  const scoped = useMemo(
    () => (user.role === 'hod' ? items.filter((i) => i.department === user.department) : items),
    [items, user],
  );

  const filtered = useMemo(
    () =>
      scoped
        .filter((i) => !dept || i.department === dept)
        .filter((i) => {
          if (idFilter === 'not_collected') return !i.idCollected;
          if (idFilter === 'with_office') return i.idCollected && !i.idReturned;
          if (idFilter === 'returned') return i.idReturned;
          return true;
        })
        .sort((a, b) => (b.date + b.arrivalTime).localeCompare(a.date + a.arrivalTime)),
    [scoped, dept, idFilter],
  );

  const repeated = useMemo(() => {
    const map = new Map<string, { studentId: string; name: string; department: string; count: number; last: string }>();
    scoped.forEach((l) => {
      const cur = map.get(l.studentId);
      if (cur) { cur.count += 1; if (l.date > cur.last) cur.last = l.date; }
      else map.set(l.studentId, { studentId: l.studentId, name: l.studentName, department: l.department, count: 1, last: l.date });
    });
    return [...map.values()].filter((r) => r.count >= settings.repeatThreshold).sort((a, b) => b.count - a.count);
  }, [scoped, settings.repeatThreshold]);

  const today = todayStr();
  const daily = Array.from({ length: 7 }, (_, i) => {
    const d = offsetDate(i - 6);
    return { name: d.slice(5), count: scoped.filter((l) => l.date === d).length };
  });
  const deptStats = DEPARTMENTS.map((d) => ({ name: d.split(' ')[0], count: scoped.filter((l) => l.department === d).length }));

  const save = async (data: Omit<Latecomer, 'id' | 'recordedBy'>) => {
    try {
      if (editing && editing !== 'new') {
        await latecomersApi.update(editing.id, data);
        toast.success('Latecomer record updated');
      } else {
        await latecomersApi.create({ ...data, recordedBy: user.name });
        toast.success('Late arrival recorded');
      }
      setEditing(null);
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  const collect = async (l: Latecomer) => { await latecomersApi.update(l.id, { idCollected: true }); toast.success(`ID card collected from ${l.studentName}`); };
  const giveBack = async (l: Latecomer) => { await latecomersApi.update(l.id, { idReturned: true }); toast.success(`ID card returned to ${l.studentName}`); };

  const exportCsv = () => {
    downloadCsv(`latecomers-${today}.csv`, [
      ['Date', 'Arrival time', 'Student', 'Student ID', 'Department', 'Reason', 'ID collected', 'ID returned'],
      ...filtered.map((l) => [l.date, l.arrivalTime, l.studentName, l.studentId, l.department, l.reason, l.idCollected ? 'Yes' : 'No', l.idReturned ? 'Yes' : 'No']),
    ]);
    toast.success('Report downloaded');
  };

  const columns: Column<Latecomer>[] = [
    { key: 'student', header: 'Student', cell: (l) => <div><p className="font-medium">{l.studentName}</p><p className="text-xs text-slate-500">{l.studentId}</p></div> },
    { key: 'dept', header: 'Department', cell: (l) => l.department },
    { key: 'when', header: 'Date & time', cell: (l) => `${prettyDate(l.date)} · ${l.arrivalTime}` },
    {
      key: 'id', header: 'ID card',
      cell: (l) => !l.idCollected ? <Badge tone="neutral">Not collected</Badge> : l.idReturned ? <Badge tone="success">Returned</Badge> : <Badge tone="warning">With office</Badge>,
    },
    ...(canWrite ? [{
      key: 'actions', header: 'Actions',
      cell: (l: Latecomer) => (
        <div className="flex flex-wrap gap-1">
          {!l.idCollected && <Button size="sm" variant="outline" icon={CreditCard} onClick={() => collect(l)}>Collect ID</Button>}
          {l.idCollected && !l.idReturned && <Button size="sm" variant="outline" icon={Undo2} onClick={() => giveBack(l)}>Return ID</Button>}
          <Button size="sm" variant="ghost" icon={Pencil} onClick={() => setEditing(l)} aria-label="Edit" />
          <Button size="sm" variant="ghost" icon={Trash2} onClick={() => setDeleting(l)} aria-label="Delete" />
        </div>
      ),
    }] : []),
  ];

  return (
    <>
      <PageHeader
        title="Latecomer Management"
        subtitle={user.role === 'hod' ? `Showing ${user.department} department only` : 'Record arrivals, track ID cards and monitor repeat latecomers'}
        actions={<>
          <Button variant="outline" icon={Download} onClick={exportCsv}>Export report (CSV)</Button>
          {canWrite && <Button variant="accent" icon={Plus} onClick={() => setEditing('new')}>Record arrival</Button>}
        </>}
      />

      <div className="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Today's latecomers" value={scoped.filter((l) => l.date === today).length} icon={Clock} />
        <StatCard label="Total records" value={scoped.length} icon={Users} tone="teal" />
        <StatCard label="IDs held by office" value={scoped.filter((l) => l.idCollected && !l.idReturned).length} icon={CreditCard} tone="warning" />
        <StatCard label={`Repeat latecomers (${settings.repeatThreshold}+)`} value={repeated.length} icon={AlertTriangle} tone="danger" />
      </div>

      <div className="mb-5 grid gap-4 lg:grid-cols-2">
        {[{ t: 'Daily latecomers (last 7 days)', d: daily }, { t: 'Department-wise latecomers', d: deptStats }].map(({ t, d }) => (
          <Card key={t}>
            <CardHeader title={t} />
            <div className="h-56 p-3">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={d}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#0D9488" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        ))}
      </div>

      <h2 className="mb-2 text-sm font-semibold text-navy">Repeated latecomers</h2>
      <div className="mb-5">
        <DataTable
          rows={repeated}
          rowKey={(r) => r.studentId}
          pageSize={5}
          emptyTitle="No repeated latecomers"
          emptyHint={`Students with ${settings.repeatThreshold} or more late arrivals appear here.`}
          columns={[
            { key: 'n', header: 'Student', cell: (r) => <div><p className="font-medium">{r.name}</p><p className="text-xs text-slate-500">{r.studentId}</p></div> },
            { key: 'd', header: 'Department', cell: (r) => r.department },
            { key: 'c', header: 'Late arrivals', cell: (r) => <Badge tone="danger">{r.count}</Badge> },
            { key: 'l', header: 'Last late date', cell: (r) => prettyDate(r.last) },
          ]}
        />
      </div>

      <h2 className="mb-2 text-sm font-semibold text-navy">All records</h2>
      <DataTable
        rows={filtered}
        rowKey={(l) => l.id}
        loading={loading}
        columns={columns}
        searchText={(l) => `${l.studentName} ${l.studentId} ${l.department}`}
        searchPlaceholder="Search by name, ID or department"
        toolbar={<>
          {user.role !== 'hod' && (
            <select className={inputCls} value={dept} onChange={(e) => setDept(e.target.value)} aria-label="Filter by department">
              <option value="">All departments</option>
              {DEPARTMENTS.map((d) => <option key={d}>{d}</option>)}
            </select>
          )}
          <select className={inputCls} value={idFilter} onChange={(e) => setIdFilter(e.target.value)} aria-label="Filter by ID card status">
            <option value="">All ID statuses</option>
            <option value="not_collected">Not collected</option>
            <option value="with_office">With office</option>
            <option value="returned">Returned</option>
          </select>
        </>}
      />

      {editing && (
        <Modal title={editing === 'new' ? 'Record late arrival' : 'Edit latecomer record'} onClose={() => setEditing(null)} size="lg">
          <LatecomerForm
            initial={editing === 'new' ? undefined : editing}
            students={users.filter((u) => u.role === 'student')}
            lateAfter={settings.lateAfterTime}
            onSubmit={save}
            onCancel={() => setEditing(null)}
          />
        </Modal>
      )}
      {deleting && (
        <ConfirmDialog
          danger
          title="Delete record?"
          message={`Delete the late arrival record of ${deleting.studentName} on ${prettyDate(deleting.date)}? This cannot be undone.`}
          confirmLabel="Delete"
          onCancel={() => setDeleting(null)}
          onConfirm={async () => { await latecomersApi.remove(deleting.id); toast.success('Record deleted'); setDeleting(null); }}
        />
      )}
    </>
  );
}
