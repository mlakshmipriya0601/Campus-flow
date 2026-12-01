import type { ComplaintStatus } from '../../types';
import { COMPLAINT_STATUS_LABELS } from '../../utils/complaints';
import { Badge } from '../ui/ui';

const TONE = {
  open: 'warning', under_review: 'info', assigned: 'info', in_progress: 'navy',
  resolved: 'success', closed: 'neutral', rejected: 'danger',
} as const;

export function ComplaintStatusBadge({ status }: { status: ComplaintStatus }) {
  return <Badge tone={TONE[status]}>{COMPLAINT_STATUS_LABELS[status]}</Badge>;
}
