import { useMemo, useState, type ReactNode } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Check, ClipboardCheck, Pencil, Play, RotateCcw, Search, UserCheck, X } from 'lucide-react';
import { useUser } from '../context/AuthContext';
import { useCollection } from '../hooks/useCollection';
import { useComplaintAction } from '../hooks/useComplaintAction';
import { complaintsApi, usersApi } from '../services';
import {
  addProgressNote, assignComplaint, changePriority, closeComplaint, rejectComplaint, reopenComplaint,
  startReview, startWork, submitResolution, updateComplaint, type ComplaintInput,
} from '../services/complaints';
import {
  PRIORITIES, canReviewComplaint, canSeeComplaint, complaintCode, getPhotos, historyOf, isAssignee, isOwner, isTerminal,
} from '../utils/complaints';
import { prettyDateTime } from '../utils/date';
import type { ComplaintPriority } from '../types';
import { Button, Card, CardHeader, EmptyState, LoadingState, PageHeader, StatusBadge, inputCls } from '../components/ui/ui';
import { Modal } from '../components/ui/Modal';
import { ComplaintForm } from '../components/complaints/ComplaintForm';
import { ComplaintStatusBadge } from '../components/complaints/ComplaintStatusBadge';
import { AssignDialog, NoteDialog } from '../components/complaints/ComplaintDialogs';

type Dialog = 'assign' | 'reject' | 'progress' | 'resolve' | 'close' | 'reopen' | 'edit' | null;

const Item = ({ label, children }: { label: string; children: ReactNode }) => (
  <div><dt className="text-xs text-slate-500">{label}</dt><dd>{children}</dd></div>
);

export default function ComplaintDetailPage() {
  const { id } = useParams();
  const user = useUser();
  const run = useComplaintAction();
  const { items, loading } = useCollection(complaintsApi);
  const { items: users } = useCollection(usersApi);
  const [dialog, setDialog] = useState<Dialog>(null);
  const [photo, setPhoto] = useState<string | null>(null);

  const c = items.find((x) => x.id === id);
  const staff = useMemo(() => users.filter((u) => u.role === 'maintenance' && u.active), [users]);

  if (loading) return <LoadingState />;
  if (!c || !canSeeComplaint(user, c)) {
    return (
      <Card className="mx-auto mt-10 max-w-md p-8 text-center">
        <EmptyState title="Complaint not found" hint="It may not exist or is not available to your role." />
        <Link to="/complaints" className="text-sm font-medium text-teal">Back to complaints</Link>
      </Card>
    );
  }

  const reviewer = canReviewComplaint(user, c);
  const assignee = isAssignee(user, c);
  const owner = isOwner(user, c);
  const photos = getPhotos(c);
  const history = historyOf(c);
  const close = () => setDialog(null);

  const save = async (data: ComplaintInput) => {
    const ok = await run(() => updateComplaint(c.id, user, data), 'Complaint updated');
    if (ok) close();
  };

  const actions = (
    <>
      <Link to="/complaints" className="inline-flex items-center gap-1.5 rounded-md border border-line bg-white px-3.5 py-2 text-sm font-medium hover:bg-slate-50"><ArrowLeft className="h-4 w-4" /> All complaints</Link>
      {reviewer && c.status === 'open' && <Button variant="outline" icon={Search} onClick={() => run(() => startReview(c.id, user), 'Review started')}>Start review</Button>}
      {reviewer && (c.status === 'open' || c.status === 'under_review') && <Button variant="accent" icon={UserCheck} onClick={() => setDialog('assign')}>Assign</Button>}
      {reviewer && (c.status === 'assigned' || c.status === 'in_progress') && <Button variant="outline" icon={UserCheck} onClick={() => setDialog('assign')}>Reassign</Button>}
      {reviewer && (c.status === 'open' || c.status === 'under_review') && <Button variant="outline" icon={X} onClick={() => setDialog('reject')}>Reject</Button>}
      {reviewer && c.status === 'resolved' && (
        <>
          <Button variant="success" icon={Check} onClick={() => setDialog('close')}>Accept and close</Button>
          <Button variant="outline" icon={RotateCcw} onClick={() => setDialog('reopen')}>Reopen</Button>
        </>
      )}
      {assignee && c.status === 'assigned' && <Button variant="accent" icon={Play} onClick={() => run(() => startWork(c.id, user), 'Work started')}>Start work</Button>}
      {assignee && c.status === 'in_progress' && (
        <>
          <Button variant="outline" icon={ClipboardCheck} onClick={() => setDialog('progress')}>Add progress update</Button>
          <Button variant="success" icon={Check} onClick={() => setDialog('resolve')}>Submit resolution</Button>
        </>
      )}
      {owner && c.status === 'open' && <Button variant="outline" icon={Pencil} onClick={() => setDialog('edit')}>Edit</Button>}
    </>
  );

  return (
    <>
      <PageHeader title={`${complaintCode(c)} · ${c.title}`} subtitle={`${c.category} · ${c.department}`} actions={actions} />

      {c.status === 'rejected' && c.rejectReason && (
        <div className="mb-4 rounded-md border border-danger/30 bg-danger/5 p-3 text-sm text-danger">Rejected: {c.rejectReason}</div>
      )}
      {c.status === 'resolved' && assignee && (
        <div className="mb-4 rounded-md border border-success/30 bg-success/5 p-3 text-sm text-success">Your resolution was submitted and is waiting for review.</div>
      )}

      <div className="mb-5 grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader title="Complaint details" action={<ComplaintStatusBadge status={c.status} />} />
          <div className="space-y-4 p-4 text-sm">
            <p className="whitespace-pre-wrap">{c.description}</p>
            <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <Item label="Complaint ID"><span className="font-mono">{complaintCode(c)}</span></Item>
              <Item label="Category">{c.category}</Item>
              <Item label="Department">{c.department}</Item>
              <Item label="Location">{c.location ?? '—'}</Item>
              <Item label="Priority">
                <div className="flex items-center gap-2">
                  <StatusBadge status={c.priority} />
                  {reviewer && !isTerminal(c.status) && (
                    <select
                      className={`${inputCls} w-auto py-1 text-xs`}
                      value={c.priority}
                      aria-label="Change priority"
                      onChange={(e) => run(() => changePriority(c.id, user, e.target.value as ComplaintPriority), 'Priority updated')}
                    >
                      {PRIORITIES.map((p) => <option key={p} value={p}>{p.charAt(0).toUpperCase() + p.slice(1)}</option>)}
                    </select>
                  )}
                </div>
              </Item>
              <Item label="Submitted by">{c.raisedByName}</Item>
              <Item label="Assigned to">{c.assignedToName ?? <span className="text-slate-400">Unassigned</span>}</Item>
              <Item label="Submitted">{prettyDateTime(c.createdAt)}</Item>
              <Item label="Last updated">{prettyDateTime(c.updatedAt ?? c.createdAt)}</Item>
            </dl>

            {c.resolution && (
              <div className="rounded-md bg-slate-50 p-3">
                <p className="text-xs font-medium text-slate-500">Resolution notes</p>
                <p className="whitespace-pre-wrap">{c.resolution}</p>
              </div>
            )}

            <div>
              <p className="mb-1 text-xs font-medium text-slate-500">Supporting photos</p>
              {photos.length === 0 ? (
                <p className="text-slate-400">No photos attached.</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {photos.map((src, i) => (
                    <button key={i} type="button" onClick={() => setPhoto(src)} className="h-24 w-24 overflow-hidden rounded-md border border-line hover:border-teal" aria-label={`View photo ${i + 1}`}>
                      <img src={src} alt={`Complaint photo ${i + 1}`} className="h-full w-full object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </Card>

        <Card>
          <CardHeader title="Status history" />
          <ol className="divide-y divide-line">
            {[...history].reverse().map((h) => (
              <li key={h.id} className="space-y-1 px-4 py-3 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <ComplaintStatusBadge status={h.status} />
                  <span className="text-xs text-slate-400">{prettyDateTime(h.at)}</span>
                </div>
                <p>{h.note}</p>
                <p className="text-xs text-slate-500">by {h.byName}</p>
              </li>
            ))}
          </ol>
        </Card>
      </div>

      {dialog === 'edit' && (
        <Modal title="Edit complaint" onClose={close} size="lg">
          <ComplaintForm initial={c} user={user} onSubmit={save} onCancel={close} />
        </Modal>
      )}
      {dialog === 'assign' && (
        <AssignDialog staff={staff} currentId={c.assignedTo} onClose={close}
          onSubmit={(sid, note) => run(() => assignComplaint(c.id, user, sid, note), 'Complaint assigned')} />
      )}
      {dialog === 'reject' && (
        <NoteDialog title="Reject complaint" label="Reason for rejection" confirmLabel="Reject complaint" danger onClose={close}
          onSubmit={(n) => run(() => rejectComplaint(c.id, user, n), 'Complaint rejected')} />
      )}
      {dialog === 'progress' && (
        <NoteDialog title="Progress update" label="What has been done so far?" confirmLabel="Save update" onClose={close}
          onSubmit={(n) => run(() => addProgressNote(c.id, user, n), 'Progress update saved')} />
      )}
      {dialog === 'resolve' && (
        <NoteDialog title="Submit resolution" label="Resolution notes" minLength={10} confirmLabel="Submit for review" onClose={close}
          intro="Describe how the problem was fixed. An administrator will review it before the complaint is closed."
          onSubmit={(n) => run(() => submitResolution(c.id, user, n), 'Resolution submitted for review')} />
      )}
      {dialog === 'close' && (
        <NoteDialog title="Close complaint" label="Closing note (optional)" minLength={0} confirmLabel="Accept and close" onClose={close}
          intro={`Accept the resolution and close ${complaintCode(c)}?`}
          onSubmit={(n) => run(() => closeComplaint(c.id, user, n), 'Complaint closed')} />
      )}
      {dialog === 'reopen' && (
        <NoteDialog title="Reopen complaint" label="What still needs to be fixed?" confirmLabel="Send back to maintenance" danger onClose={close}
          onSubmit={(n) => run(() => reopenComplaint(c.id, user, n), 'Complaint reopened')} />
      )}
      {photo && (
        <Modal title="Photo" onClose={() => setPhoto(null)} size="lg">
          <img src={photo} alt="Complaint evidence" className="mx-auto max-h-[70vh] rounded-md" />
        </Modal>
      )}
    </>
  );
}
