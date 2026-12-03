import type { Complaint, ComplaintHistoryEntry, ComplaintPriority, ComplaintStatus, User } from '../types';

export const COMPLAINT_STATUS_LABELS: Record<ComplaintStatus, string> = {
  open: 'Submitted',
  under_review: 'Under review',
  assigned: 'Assigned',
  in_progress: 'In progress',
  resolved: 'Resolved (awaiting review)',
  closed: 'Closed',
  rejected: 'Rejected',
};

export const COMPLAINT_STATUSES = Object.keys(COMPLAINT_STATUS_LABELS) as ComplaintStatus[];
export const PRIORITIES: ComplaintPriority[] = ['low', 'medium', 'high', 'critical'];

export const isTerminal = (s: ComplaintStatus) => s === 'closed' || s === 'rejected';
/** Not yet assigned or worked on. */
export const isPending = (s: ComplaintStatus) => s === 'open' || s === 'under_review' || s === 'assigned';

/** "CMP-1" for seeded ids like "cm1", "CMP-AB12CD3" for generated ids. */
export const complaintCode = (c: Complaint) => `CMP-${c.id.replace(/^[a-z]+_?/i, '').toUpperCase() || c.id.toUpperCase()}`;

export const getPhotos = (c: Complaint): string[] => c.photos ?? (c.photo ? [c.photo] : []);

/** Stored history, or a baseline derived from the record for older demo data. */
export function historyOf(c: Complaint): ComplaintHistoryEntry[] {
  if (c.history && c.history.length) return c.history;
  const base: ComplaintHistoryEntry[] = [{ id: 'h0', status: 'open', note: 'Complaint submitted', byName: c.raisedByName, at: c.createdAt }];
  if (c.status !== 'open') base.push({ id: 'h1', status: c.status, note: 'Status from demo data (no earlier history recorded)', byName: '—', at: c.updatedAt ?? c.createdAt });
  return base;
}

export const isAssignee = (user: User, c: Complaint) => user.role === 'maintenance' && c.assignedTo === user.id;
export const isOwner = (user: User, c: Complaint) => user.role === 'faculty' && c.raisedBy === user.id;

/** Super Admin and Campus Administrator: all complaints. HOD: their own department only. */
export function canReviewComplaint(user: User, c: Complaint) {
  if (user.role === 'super_admin' || user.role === 'campus_admin') return true;
  return user.role === 'hod' && user.department === c.department;
}

/** Who can open a complaint. Students, Security and Event Coordinator never see complaints. */
export function canSeeComplaint(user: User, c: Complaint) {
  return canReviewComplaint(user, c) || isOwner(user, c) || isAssignee(user, c);
}
