import type { CampusEvent, EventRegistration, User } from '../types';
import { todayStr } from './date';

export const TEAM_MIN = 2;
export const TEAM_MAX = 5;

/** Demo attendance code. Older seeded registrations have no stored code, so one is derived from the id. */
export const regCode = (r: EventRegistration) => r.code ?? `EV-${r.id.toUpperCase()}`;

export const randomCode = () => `EV-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;

/** Who may create events is in permissions.ts ('event.create'). Managing a specific event: */
export function canManageEvent(user: User, event: CampusEvent) {
  return user.role === 'super_admin' || user.role === 'event_coordinator' || event.organizerId === user.id;
}

/** Event details can be edited only before approval (a rejected event can be fixed and resubmitted). */
export const canEditEvent = (user: User, event: CampusEvent) =>
  canManageEvent(user, event) && (event.status === 'pending' || event.status === 'rejected');

/** Read-only view of participants: managers, Campus Administrator, and the HOD of the event's department. */
export function canViewParticipants(user: User, event: CampusEvent) {
  return (
    canManageEvent(user, event) ||
    user.role === 'campus_admin' ||
    (user.role === 'hod' && user.department === event.department)
  );
}

/** Students and other viewers only see approved or completed events; creators also see their own. */
export function canSeeEvent(user: User, event: CampusEvent) {
  if (user.role === 'super_admin' || user.role === 'campus_admin' || user.role === 'event_coordinator') return true;
  if (event.organizerId === user.id) return true;
  if (user.role === 'hod' && event.department === user.department) return true;
  return event.status === 'approved' || event.status === 'completed';
}

export const isUpcoming = (e: CampusEvent) => e.status === 'approved' && e.date >= todayStr();

export const timeRange = (e: CampusEvent) => (e.endTime ? `${e.startTime}–${e.endTime}` : e.startTime);

export function averageRating(regs: EventRegistration[]) {
  const rated = regs.filter((r) => typeof r.feedbackRating === 'number');
  if (!rated.length) return null;
  return rated.reduce((s, r) => s + (r.feedbackRating ?? 0), 0) / rated.length;
}
