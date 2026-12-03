import { useMemo, useState } from 'react';
import { Ban, Check, Eye, Plus, ScanLine, ShieldCheck, X } from 'lucide-react';
import { useUser } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useCollection } from '../hooks/useCollection';
import { gateLogsApi, gatePassesApi } from '../services';
import {
  GatePassError, cancelGatePass, decideGatePass, recordExit, recordReturn, submitGatePass,
  verifyCode, verifyStudent,
} from '../services/gatePass';
import { can } from '../utils/permissions';
import { canCancel, canReviewPass, fmtLocal } from '../utils/gatePass';
import { todayStr } from '../utils/date';
import type { GateLog, GatePass } from '../types';
import { Button, DemoNote, Field, PageHeader, StatCard, inputCls } from '../components/ui/ui';
import { DataTable, type Column } from '../components/ui/DataTable';
import { ConfirmDialog, Modal } from '../components/ui/Modal';
import { GatePassForm, type GatePassFormData } from '../components/gatepass/GatePassForm';
import { GatePassDetails } from '../components/gatepass/GatePassDetails';
import { PassStatus } from '../components/gatepass/PassStatus';
import { ResultBadge } from '../components/gatepass/ResultBadge';
import { QrVerifier, type Lookup } from '../components/gatepass/QrVerifier';
import { GeoFencePanel } from '../components/gatepass/GeoFencePanel';
import { CheckCircle2, DoorOpen, Hourglass, LogIn, LogOut } from 'lucide-react';

export default function GatePassPage() {
  const user = useUser();
  const toast = useToast();
  const { items, loading } = useCollection(gatePassesApi);
  const { items: logs, loading: logsLoading } = useCollection(gateLogsApi);

  const isStudent = can(user.role, 'gatepass.request');
  const isReviewer = can(user.role, 'gatepass.review');
  const isSecurity = can(user.role, 'gatepass.verify');
  const seesQr = isStudent || user.role === 'super_admin' || user.role === 'campus_admin';

  const [status, setStatus] = useState('');
  const [creating, setCreating] = useState(false);
  const [viewing, setViewing] = useState<GatePass | null>(null);
  const [rejecting, setRejecting] = useState<GatePass | null>(null);
  const [reason, setReason] = useState('');
  const [cancelling, setCancelling] = useState<GatePass | null>(null);
  const [lookup, setLookup] = useState<Lookup | null>(null);

  // Visibility by role: students see their own, reviewers their scope, security only decided passes.
  const visible = useMemo(() => {
    if (isStudent) return items.filter((p) => p.studentId === user.id);
    if (isSecurity) return items.filter((p) => ['approved', 'exited', 'returned'].includes(p.status));
    return items.filter((p) => canReviewPass(user, p));
  }, [items, user, isStudent, isSecurity]);

  const rows = useMemo(
    () => visible.filter((p) => !status || p.status === status).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [visible, status],
  );

  const run = async (fn: () => Promise<void>, okMessage: string) => {
    try {
      await fn();
      toast.success(okMessage);
    } catch (e) {
      toast.error(e instanceof GatePassError ? e.message : 'Something went wrong. Please try again.');
    }
  };

  const submit = async (d: GatePassFormData) => {
    try {
      const p = await submitGatePass(user, d);
      toast.success(`Request ${p.qrCode} submitted`);
      setCreating(false);
    } catch (e) {
      toast.error(e instanceof GatePassError ? e.message : 'Could not submit the request.');
    }
  };

  const reject = async () => {
    if (!rejecting) return;
    if (reason.trim().length < 3) { toast.error('Please enter a reason for rejection'); return; }
    await run(() => decideGatePass(rejecting.id, user, 'rejected', reason), 'Gate pass rejected');
    setRejecting(null);
    setReason('');
  };

  const lookupCode = async (code: string) => {
    const { pass, evaluation } = await verifyCode(code, user);
    setLookup({ code: code.trim().toUpperCase(), passId: pass?.id });
    if (evaluation.result !== 'valid') toast.error(evaluation.message);
  };

  const today = todayStr();
  const stat = {
    pending: visible.filter((p) => p.status === 'pending' || p.status === 'verified').length,
    approved: visible.filter((p) => p.status === 'approved').length,
    out: visible.filter((p) => p.status === 'exited').length,
    exitsToday: visible.filter((p) => p.actualExit?.slice(0, 10) === today).length,
    returnsToday: visible.filter((p) => p.actualReturn?.slice(0, 10) === today).length,
  };

  const columns: Column<GatePass>[] = [
    { key: 'code', header: 'Pass', cell: (p) => <span className="font-mono text-xs font-semibold">{p.qrCode}</span> },
    ...(!isStudent ? [{ key: 'stu', header: 'Student', cell: (p: GatePass) => <div><p className="font-medium">{p.studentName}</p><p className="text-xs text-slate-500">{p.rollNo} · {p.department}</p></div> }] : []),
    { key: 'reason', header: 'Reason', cell: (p) => <div><p>{p.reason}</p>{p.status === 'rejected' && p.remarks && <p className="text-xs text-danger">Reason: {p.remarks}</p>}</div> },
    { key: 'win', header: 'Exit → Return', cell: (p) => <span className="whitespace-nowrap text-xs">{fmtLocal(p.expectedExit)} → {fmtLocal(p.expectedReturn)}</span> },
    { key: 'st', header: 'Status', cell: (p) => <PassStatus pass={p} /> },
    {
      key: 'act', header: 'Actions',
      cell: (p) => (
        <div className="flex flex-wrap gap-1">
          <Button size="sm" variant="ghost" icon={Eye} aria-label={`View ${p.qrCode}`} onClick={() => setViewing(p)} />
          {isReviewer && p.status === 'pending' && (
            <Button size="sm" variant="outline" icon={ShieldCheck} onClick={() => run(() => verifyStudent(p.id, user), 'Student verified')}>Verify</Button>
          )}
          {isReviewer && (p.status === 'pending' || p.status === 'verified') && (
            <>
              <Button size="sm" variant="success" icon={Check} onClick={() => run(() => decideGatePass(p.id, user, 'approved'), 'Gate pass approved')}>Approve</Button>
              <Button size="sm" variant="outline" icon={X} onClick={() => setRejecting(p)}>Reject</Button>
            </>
          )}
          {isStudent && canCancel(p) && <Button size="sm" variant="ghost" icon={Ban} onClick={() => setCancelling(p)}>Cancel</Button>}
          {isSecurity && (p.status === 'approved' || p.status === 'exited') && (
            <Button size="sm" variant="outline" icon={ScanLine} onClick={() => lookupCode(p.qrCode)}>Verify</Button>
          )}
        </div>
      ),
    },
  ];

  const logColumns: Column<GateLog>[] = [
    { key: 't', header: 'Time', cell: (l) => <span className="whitespace-nowrap text-xs">{fmtLocal(l.createdAt)}</span> },
    { key: 'a', header: 'Action', cell: (l) => <span className="capitalize">{l.action}</span> },
    { key: 'c', header: 'Pass', cell: (l) => <span className="font-mono text-xs">{l.code}</span> },
    { key: 's', header: 'Student', cell: (l) => (l.studentName ? `${l.studentName} (${l.rollNo})` : '—') },
    { key: 'r', header: 'Result', cell: (l) => <ResultBadge result={l.result} /> },
    { key: 'n', header: 'Note', cell: (l) => <span className="text-xs text-slate-500">{l.note}</span> },
    { key: 'by', header: 'By', cell: (l) => l.recordedBy },
  ];

  const subtitle = isStudent ? 'Request a gate pass and track its status'
    : isSecurity ? 'Verify approved passes and record exits and returns'
    : user.role === 'hod' || user.role === 'faculty' ? `Review requests from ${user.department} students`
    : 'Monitor and approve gate pass requests';

  return (
    <>
      <PageHeader
        title="Gate Pass Management"
        subtitle={subtitle}
        actions={isStudent && <Button variant="accent" icon={Plus} onClick={() => setCreating(true)}>New gate pass request</Button>}
      />

      <div className="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label={isStudent ? 'My pending requests' : 'Awaiting decision'} value={stat.pending} icon={Hourglass} tone="warning" />
        <StatCard label="Approved (not yet used)" value={stat.approved} icon={CheckCircle2} tone="success" />
        <StatCard label="Currently outside" value={stat.out} icon={DoorOpen} tone="teal" />
        {isSecurity
          ? <StatCard label="Exits / returns today" value={`${stat.exitsToday} / ${stat.returnsToday}`} icon={LogOut} />
          : <StatCard label="Total records" value={visible.length} icon={LogIn} />}
      </div>

      {isSecurity && (
        <div className="mb-5">
          <QrVerifier
            passes={items}
            lookup={lookup}
            onLookup={lookupCode}
            onExit={async (p) => { await run(() => recordExit(p.id, user), 'Exit recorded'); }}
            onReturn={async (p) => { await run(() => recordReturn(p.id, user), 'Return recorded'); }}
          />
        </div>
      )}

      <h2 className="mb-2 text-sm font-semibold text-navy">{isStudent ? 'My gate passes' : isSecurity ? 'Approved and active passes' : 'Gate pass requests'}</h2>
      <DataTable
        rows={rows}
        rowKey={(p) => p.id}
        loading={loading}
        columns={columns}
        searchText={(p) => `${p.qrCode} ${p.studentName} ${p.rollNo} ${p.reason}`}
        searchPlaceholder={isSecurity ? 'Search by student ID or pass ID' : 'Search by pass ID, student or reason'}
        emptyTitle="No gate passes found"
        emptyHint={isStudent ? 'Use “New gate pass request” to apply.' : 'Try changing the search or filter.'}
        toolbar={
          <select className={inputCls} value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter by status">
            <option value="">All statuses</option>
            {['pending', 'verified', 'approved', 'rejected', 'cancelled', 'exited', 'returned'].map((s) => (
              <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>
            ))}
          </select>
        }
      />

      {(isSecurity || user.role === 'super_admin' || user.role === 'campus_admin') && (
        <>
          <h2 className="mb-2 mt-6 text-sm font-semibold text-navy">Entry and exit history</h2>
          <DataTable
            rows={[...logs].sort((a, b) => b.createdAt.localeCompare(a.createdAt))}
            rowKey={(l) => l.id}
            loading={logsLoading}
            columns={logColumns}
            pageSize={6}
            searchText={(l) => `${l.code} ${l.studentName ?? ''} ${l.rollNo ?? ''} ${l.action}`}
            searchPlaceholder="Search history by pass or student ID"
            emptyTitle="No verification records yet"
          />
        </>
      )}

      {(isStudent || isSecurity) && (
        <div className="mt-6">
          <GeoFencePanel />
        </div>
      )}
      {!isStudent && !isSecurity && (
        <div className="mt-4"><DemoNote>Gate pass checks are demo logic running in this browser. Geo-fencing is available to students and security staff.</DemoNote></div>
      )}

      {creating && (
        <Modal title="New gate pass request" onClose={() => setCreating(false)} size="lg">
          <GatePassForm student={user} onSubmit={submit} onCancel={() => setCreating(false)} />
        </Modal>
      )}

      {viewing && (
        <Modal title="Gate pass details" onClose={() => setViewing(null)}>
          <GatePassDetails pass={items.find((p) => p.id === viewing.id) ?? viewing} showQr={seesQr && (!isStudent || viewing.studentId === user.id)} />
        </Modal>
      )}

      {rejecting && (
        <Modal title="Reject gate pass" onClose={() => { setRejecting(null); setReason(''); }}>
          <p className="mb-3 text-sm">{rejecting.studentName} ({rejecting.rollNo}) · {rejecting.reason}</p>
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
          title="Cancel gate pass request?"
          message={`Cancel request ${cancelling.qrCode}? You can submit a new request later.`}
          confirmLabel="Cancel request"
          onCancel={() => setCancelling(null)}
          onConfirm={async () => { await run(() => cancelGatePass(cancelling.id, user), 'Request cancelled'); setCancelling(null); }}
        />
      )}
    </>
  );
}
