import { useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { Link, useParams } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { ArrowLeft, Award, Check, CheckCircle2, Download, MessageSquare, Plus, ScanLine, Star, Trash2, UserPlus, Users, X } from 'lucide-react';
import { useUser } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useCollection } from '../hooks/useCollection';
import { useEventAction } from '../hooks/useEventAction';
import { eventsApi, registrationsApi, usersApi } from '../services';
import {
  addScheduleItem, cancelRegistration, completeEvent, issueCertificates, recordAttendance,
  recordAttendanceByCode, registerIndividual, registerTeam, removeParticipant, removeScheduleItem,
  submitFeedback,
} from '../services/events';
import { can } from '../utils/permissions';
import { averageRating, canManageEvent, canSeeEvent, canViewParticipants, regCode, timeRange } from '../utils/events';
import { downloadCsv } from '../utils/csv';
import { prettyDate, prettyDateTime, todayStr } from '../utils/date';
import type { EventRegistration } from '../types';
import {
  Badge, Button, Card, CardHeader, DemoNote, EmptyState, Field, LoadingState, PageHeader, StatusBadge, inputCls,
} from '../components/ui/ui';
import { DataTable, type Column } from '../components/ui/DataTable';
import { ConfirmDialog, Modal } from '../components/ui/Modal';
import { EventDecision } from '../components/events/EventDecision';
import { TeamRegistrationForm } from '../components/events/TeamRegistrationForm';
import { FeedbackForm } from '../components/events/FeedbackForm';
import { CertificateView } from '../components/events/CertificateView';

const Item = ({ label, children }: { label: string; children: ReactNode }) => (
  <div><dt className="text-xs text-slate-500">{label}</dt><dd>{children}</dd></div>
);

export default function EventDetailPage() {
  const { id } = useParams();
  const user = useUser();
  const toast = useToast();
  const run = useEventAction();
  const { items: events, loading } = useCollection(eventsApi);
  const { items: allRegs } = useCollection(registrationsApi);
  const { items: users } = useCollection(usersApi);

  const [teamOpen, setTeamOpen] = useState(false);
  const [feedbackFor, setFeedbackFor] = useState<EventRegistration | null>(null);
  const [certFor, setCertFor] = useState<EventRegistration | null>(null);
  const [removing, setRemoving] = useState<EventRegistration | null>(null);
  const [cancelling, setCancelling] = useState<EventRegistration | null>(null);
  const [code, setCode] = useState('');
  const [sessionTime, setSessionTime] = useState('');
  const [sessionTitle, setSessionTitle] = useState('');

  const event = events.find((e) => e.id === id);
  const regs = useMemo(() => allRegs.filter((r) => r.eventId === id), [allRegs, id]);
  const userById = useMemo(() => new Map(users.map((u) => [u.id, u])), [users]);

  if (loading) return <LoadingState />;
  if (!event || !canSeeEvent(user, event)) {
    return (
      <Card className="mx-auto mt-10 max-w-md p-8 text-center">
        <EmptyState title="Event not found" hint="It may have been deleted or is not available to your role." />
        <Link to="/events" className="text-sm font-medium text-teal">Back to events</Link>
      </Card>
    );
  }

  const isStudent = can(user.role, 'event.register');
  const manager = canManageEvent(user, event);
  const viewer = canViewParticipants(user, event);
  const myReg = regs.find((r) => r.userId === user.id);
  const seatsLeft = Math.max(0, event.capacity - regs.length);
  const canOpenRegistration = event.status === 'approved' && event.date >= todayStr();
  const avg = averageRating(regs);
  const feedbacks = regs.filter((r) => r.feedbackRating);
  const attendedCount = regs.filter((r) => r.attended).length;

  const registerBlockedReason =
    event.status !== 'approved' ? (event.status === 'completed' ? 'This event is completed.' : 'Registration opens after approval.')
    : event.date < todayStr() ? 'This event has already taken place.'
    : seatsLeft === 0 ? 'This event is full.'
    : null;

  const candidates = users.filter((u) => u.role === 'student' && u.active && u.id !== user.id && !regs.some((r) => r.userId === u.id));

  const submitAttendance = async (ev: FormEvent) => {
    ev.preventDefault();
    const ok = await run(
      () => recordAttendanceByCode(event.id, code, user),
      (r) => `${r.reg.name} marked present${r.offDay ? ' (the event is not today — the demo allows this)' : ''}`,
    );
    if (ok) setCode('');
  };

  const addSession = async (ev: FormEvent) => {
    ev.preventDefault();
    const ok = await run(() => addScheduleItem(event.id, user, sessionTime, sessionTitle), () => 'Session added');
    if (ok) { setSessionTime(''); setSessionTitle(''); }
  };

  const exportParticipants = () => {
    downloadCsv(`${event.title.replace(/\W+/g, '-')}-participants.csv`, [
      ['Name', 'Student ID', 'Department', 'Team', 'Team role', 'Attended', 'Feedback rating', 'Certificate'],
      ...regs.map((r) => {
        const u = userById.get(r.userId);
        return [r.name, u?.studentId ?? '', u?.department ?? '', r.teamName ?? '', r.teamName ? (r.teamLeader ? 'Leader' : 'Member') : '', r.attended ? 'Yes' : 'No', r.feedbackRating ?? '', r.certificateId ?? ''];
      }),
    ]);
    toast.success('Participant list downloaded');
  };

  const columns: Column<EventRegistration>[] = [
    { key: 'n', header: 'Participant', cell: (r) => <div><p className="font-medium">{r.name}</p><p className="text-xs text-slate-500">{userById.get(r.userId)?.studentId ?? '—'} · {userById.get(r.userId)?.department ?? ''}</p></div> },
    { key: 't', header: 'Team', cell: (r) => (r.teamName ? <span>{r.teamName} {r.teamLeader && <Badge tone="navy">Leader</Badge>}</span> : 'Individual') },
    { key: 'a', header: 'Attendance', cell: (r) => (r.attended ? <Badge tone="success">Present</Badge> : <Badge tone="neutral">Not recorded</Badge>) },
    { key: 'f', header: 'Feedback', cell: (r) => (r.feedbackRating ? `${r.feedbackRating}/5` : '—') },
    { key: 'c', header: 'Certificate', cell: (r) => (r.certificateIssued ? <Badge tone="success">Issued</Badge> : '—') },
    ...(manager ? [{
      key: 'act', header: 'Actions',
      cell: (r: EventRegistration) => (
        <div className="flex flex-wrap gap-1">
          {!r.attended && (event.status === 'approved' || event.status === 'completed') && (
            <Button size="sm" variant="outline" icon={Check} onClick={() => run(() => recordAttendance(r.id, user), (x) => `${x.reg.name} marked present`)}>Present</Button>
          )}
          {r.certificateIssued && <Button size="sm" variant="ghost" icon={Award} aria-label="View certificate" onClick={() => setCertFor(r)} />}
          {event.status !== 'completed' && <Button size="sm" variant="ghost" icon={Trash2} aria-label={`Remove ${r.name}`} onClick={() => setRemoving(r)} />}
        </div>
      ),
    }] : []),
  ];

  return (
    <>
      <PageHeader
        title={event.title}
        subtitle={`${event.category} · ${event.department}`}
        actions={<>
          <Link to="/events" className="inline-flex items-center gap-1.5 rounded-md border border-line bg-white px-3.5 py-2 text-sm font-medium hover:bg-slate-50"><ArrowLeft className="h-4 w-4" /> All events</Link>
          <EventDecision event={event} size="md" />
          {manager && event.status === 'approved' && (
            <Button variant="primary" icon={CheckCircle2} onClick={() => run(() => completeEvent(event.id, user), () => 'Event marked as completed')}>Mark completed</Button>
          )}
        </>}
      />

      {event.status === 'rejected' && (
        <div className="mb-4 rounded-md border border-danger/30 bg-danger/5 p-3 text-sm text-danger">
          This event was rejected{event.rejectReason ? `: ${event.rejectReason}` : '.'} {manager && 'Edit it from the events list to resubmit.'}
        </div>
      )}

      <div className="mb-5 grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader title="Event details" action={<StatusBadge status={event.status} />} />
          <div className="space-y-4 p-4 text-sm">
            <p>{event.description}</p>
            <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <Item label="Date">{prettyDate(event.date)}</Item>
              <Item label="Time">{timeRange(event)}</Item>
              <Item label="Venue">{event.venue}</Item>
              <Item label="Organizer">{event.organizerName}</Item>
              <Item label="Registration">{event.teamEvent ? 'Team' : 'Individual'}</Item>
              <Item label="Seats">{regs.length} / {event.capacity} taken</Item>
              <Item label="Hall booking">
                {event.hallBookingId ? <Badge tone="success">Confirmed via Hall Booking</Badge>
                  : event.hallId ? <Badge tone="warning">Booked on approval</Badge>
                  : <span className="text-slate-500">Not a bookable hall</span>}
              </Item>
              {viewer && <Item label="Attendance">{attendedCount} of {regs.length} present</Item>}
            </dl>
          </div>
        </Card>

        <Card>
          <CardHeader title="Schedule" />
          {(event.schedule ?? []).length === 0 ? (
            <p className="p-4 text-sm text-slate-500">No sessions added yet.</p>
          ) : (
            <ul className="divide-y divide-line">
              {(event.schedule ?? []).map((s) => (
                <li key={s.id} className="flex items-center justify-between gap-2 px-4 py-2.5 text-sm">
                  <span><strong className="mr-2 text-navy">{s.time}</strong>{s.title}</span>
                  {manager && event.status !== 'completed' && event.status !== 'rejected' && (
                    <Button size="sm" variant="ghost" icon={X} aria-label={`Remove ${s.title}`} onClick={() => run(() => removeScheduleItem(event.id, user, s.id))} />
                  )}
                </li>
              ))}
            </ul>
          )}
          {manager && event.status !== 'completed' && event.status !== 'rejected' && (
            <form onSubmit={addSession} className="space-y-2 border-t border-line p-4" noValidate>
              <div className="grid grid-cols-3 gap-2">
                <input type="time" className={inputCls} value={sessionTime} onChange={(e) => setSessionTime(e.target.value)} aria-label="Session time" />
                <input className={`${inputCls} col-span-2`} placeholder="Session title" value={sessionTitle} onChange={(e) => setSessionTitle(e.target.value)} aria-label="Session title" />
              </div>
              <Button type="submit" size="sm" variant="outline" icon={Plus}>Add session</Button>
            </form>
          )}
        </Card>
      </div>

      {/* Student registration */}
      {isStudent && (
        <Card className="mb-5">
          <CardHeader title="My registration" />
          <div className="p-4 text-sm">
            {myReg ? (
              <div className="flex flex-col gap-4 sm:flex-row">
                <div className="flex flex-col items-center gap-1 rounded-md border border-line p-3">
                  <QRCodeSVG value={regCode(myReg)} size={120} />
                  <p className="font-mono text-xs">{regCode(myReg)}</p>
                </div>
                <div className="flex-1 space-y-2">
                  <p>
                    You are registered{myReg.teamName ? <> with team <strong>{myReg.teamName}</strong> {myReg.teamLeader ? '(leader)' : '(member)'}</> : ' individually'}.
                    {' '}Attendance: {myReg.attended ? <Badge tone="success">Present</Badge> : <Badge tone="neutral">Not recorded</Badge>}
                  </p>
                  <p className="text-xs text-slate-500">Show this demo QR code or read out the code to the organizer for attendance. It is not secure authentication.</p>
                  <div className="flex flex-wrap gap-2">
                    {myReg.certificateIssued && <Button size="sm" variant="accent" icon={Award} onClick={() => setCertFor(myReg)}>View certificate</Button>}
                    {myReg.attended && event.status === 'completed' && !myReg.feedbackRating && (
                      <Button size="sm" variant="outline" icon={MessageSquare} onClick={() => setFeedbackFor(myReg)}>Give feedback</Button>
                    )}
                    {myReg.feedbackRating && <Badge tone="info">Feedback given: {myReg.feedbackRating}/5</Badge>}
                    {canOpenRegistration && !myReg.attended && (!myReg.teamName || myReg.teamLeader) && (
                      <Button size="sm" variant="ghost" icon={X} onClick={() => setCancelling(myReg)}>{myReg.teamName ? 'Cancel team registration' : 'Cancel registration'}</Button>
                    )}
                  </div>
                </div>
              </div>
            ) : registerBlockedReason ? (
              <p className="text-slate-500">{registerBlockedReason}</p>
            ) : (
              <div className="flex flex-wrap items-center gap-3">
                <p className="text-slate-600">{seatsLeft} seat{seatsLeft === 1 ? '' : 's'} left.</p>
                {event.teamEvent ? (
                  <Button variant="accent" icon={UserPlus} onClick={() => setTeamOpen(true)}>Register a team</Button>
                ) : (
                  <Button variant="accent" icon={UserPlus} onClick={() => run(() => registerIndividual(event.id, user), () => 'Registered successfully')}>Register for this event</Button>
                )}
              </div>
            )}
          </div>
        </Card>
      )}

      {/* QR attendance (demo) */}
      {manager && (event.status === 'approved' || event.status === 'completed') && (
        <Card className="mb-5">
          <CardHeader title="QR attendance (demo)" />
          <div className="space-y-3 p-4">
            <DemoNote>Camera scanning needs device integration. Type or paste the code shown under the participant’s QR code. Each code can be used once.</DemoNote>
            <form onSubmit={submitAttendance} className="flex flex-col gap-2 sm:flex-row sm:items-end" noValidate>
              <div className="flex-1"><Field label="Attendance code"><input className={inputCls} placeholder="EV-XXXXXX" value={code} onChange={(e) => setCode(e.target.value)} /></Field></div>
              <Button type="submit" variant="accent" icon={ScanLine}>Record attendance</Button>
            </form>
          </div>
        </Card>
      )}

      {/* Participants */}
      {viewer && (
        <div className="mb-5">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-1.5 text-sm font-semibold text-navy"><Users className="h-4 w-4" /> Participants ({regs.length})</h2>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" icon={Download} disabled={regs.length === 0} onClick={exportParticipants}>Export CSV</Button>
              {manager && event.status === 'completed' && (
                <Button size="sm" variant="accent" icon={Award} onClick={() => run(() => issueCertificates(event.id, user), (n) => `${n} certificate${n === 1 ? '' : 's'} issued`)}>Issue certificates</Button>
              )}
            </div>
          </div>
          <DataTable
            rows={regs}
            rowKey={(r) => r.id}
            columns={columns}
            searchText={(r) => `${r.name} ${r.teamName ?? ''} ${userById.get(r.userId)?.studentId ?? ''}`}
            searchPlaceholder="Search participants"
            emptyTitle="No participants yet"
            emptyHint="Registrations will appear here."
          />
        </div>
      )}

      {/* Feedback summary */}
      {viewer && (
        <Card>
          <CardHeader title="Feedback" action={avg !== null ? <Badge tone="info"><Star className="mr-1 h-3 w-3" />{avg.toFixed(1)} / 5 · {feedbacks.length}</Badge> : undefined} />
          {feedbacks.length === 0 ? (
            <p className="p-4 text-sm text-slate-500">No feedback yet. It opens to attended participants once the event is marked completed.</p>
          ) : (
            <ul className="divide-y divide-line">
              {feedbacks.map((r) => (
                <li key={r.id} className="px-4 py-2.5 text-sm">
                  <p className="font-medium">{r.name} <span className="font-normal text-slate-500">· {r.feedbackRating}/5</span></p>
                  {r.feedbackComment && <p className="text-slate-600">{r.feedbackComment}</p>}
                </li>
              ))}
            </ul>
          )}
        </Card>
      )}

      <p className="mt-4 text-xs text-slate-400">Created {prettyDateTime(event.createdAt)}</p>

      {teamOpen && (
        <Modal title="Team registration" onClose={() => setTeamOpen(false)}>
          <TeamRegistrationForm
            lead={user}
            candidates={candidates}
            onCancel={() => setTeamOpen(false)}
            onSubmit={async (name, members) => {
              const ok = await run(() => registerTeam(event.id, user, name, members), () => 'Team registered successfully');
              if (ok) setTeamOpen(false);
            }}
          />
        </Modal>
      )}

      {feedbackFor && (
        <Modal title="Event feedback" onClose={() => setFeedbackFor(null)}>
          <FeedbackForm
            onCancel={() => setFeedbackFor(null)}
            onSubmit={async (rating, comment) => {
              const ok = await run(() => submitFeedback(feedbackFor.id, user, rating, comment), () => 'Thank you for your feedback');
              if (ok) setFeedbackFor(null);
            }}
          />
        </Modal>
      )}

      {certFor && (
        <Modal title="Certificate" onClose={() => setCertFor(null)}>
          <CertificateView event={event} reg={allRegs.find((r) => r.id === certFor.id) ?? certFor} />
        </Modal>
      )}

      {removing && (
        <ConfirmDialog
          danger
          title="Remove participant?"
          message={`Remove ${removing.name} from “${event.title}”? They will be notified.`}
          confirmLabel="Remove"
          onCancel={() => setRemoving(null)}
          onConfirm={async () => { await run(() => removeParticipant(removing.id, user), () => 'Participant removed'); setRemoving(null); }}
        />
      )}

      {cancelling && (
        <ConfirmDialog
          danger
          title={cancelling.teamName ? 'Cancel team registration?' : 'Cancel registration?'}
          message={cancelling.teamName ? `This removes every member of team “${cancelling.teamName}” from the event.` : `Cancel your registration for “${event.title}”?`}
          confirmLabel="Cancel registration"
          onCancel={() => setCancelling(null)}
          onConfirm={async () => { await run(() => cancelRegistration(cancelling.id, user), () => 'Registration cancelled'); setCancelling(null); }}
        />
      )}
    </>
  );
}
