import { useState } from 'react';
import { Check, X } from 'lucide-react';
import { useUser } from '../../context/AuthContext';
import { useEventAction } from '../../hooks/useEventAction';
import { decideEvent } from '../../services/events';
import { can } from '../../utils/permissions';
import type { CampusEvent } from '../../types';
import { Button, Field, inputCls } from '../ui/ui';
import { Modal } from '../ui/Modal';

/** Approve / Reject buttons (with a reason dialog) for Super Admin and Campus Administrator. */
export function EventDecision({ event, size = 'sm' }: { event: CampusEvent; size?: 'sm' | 'md' }) {
  const user = useUser();
  const run = useEventAction();
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');

  if (!can(user.role, 'event.approve') || event.status !== 'pending') return null;

  const reject = async () => {
    if (reason.trim().length < 3) { setError('Please enter a reason for rejection'); return; }
    const done = await run(() => decideEvent(event.id, user, 'rejected', reason), () => 'Event rejected');
    if (done) { setRejecting(false); setReason(''); setError(''); }
  };

  return (
    <>
      <Button size={size} variant="success" icon={Check} onClick={() => run(() => decideEvent(event.id, user, 'approved'), () => 'Event approved')}>Approve</Button>
      <Button size={size} variant="outline" icon={X} onClick={() => setRejecting(true)}>Reject</Button>
      {rejecting && (
        <Modal title="Reject event" onClose={() => { setRejecting(false); setReason(''); setError(''); }}>
          <p className="mb-3 text-sm">{event.title} · {event.organizerName}</p>
          <Field label="Reason for rejection" error={error}>
            <textarea className={inputCls} rows={3} value={reason} onChange={(e) => setReason(e.target.value)} />
          </Field>
          <div className="mt-4 flex justify-end gap-2">
            <Button variant="outline" onClick={() => { setRejecting(false); setReason(''); setError(''); }}>Back</Button>
            <Button variant="danger" onClick={reject}>Reject event</Button>
          </div>
        </Modal>
      )}
    </>
  );
}
