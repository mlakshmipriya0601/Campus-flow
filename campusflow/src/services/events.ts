import type { CampusEvent, ScheduleItem, User } from '../types';
import { eventsApi, hallBookingsApi, notify, registrationsApi, usersApi } from './index';
import { newId } from './collection';
import { HALLS } from '../data/constants';
import { findConflict } from '../utils/booking';
import { canEditEvent, canManageEvent, randomCode, regCode, TEAM_MAX, TEAM_MIN } from '../utils/events';
import { isoNow, prettyDate, todayStr } from '../utils/date';

/**
 * College event business rules. Today these run in the browser against localStorage.
 * Future Python REST mapping (planned, NOT implemented):
 *   submitEvent / updateEvent / deleteEvent -> POST/PUT/DELETE /api/events
 *   decideEvent       -> POST /api/events/{id}/approve | /reject   (also creates the hall booking server-side)
 *   completeEvent     -> POST /api/events/{id}/complete
 *   registerIndividual/registerTeam -> POST /api/events/{id}/registrations
 *   cancelRegistration/removeParticipant -> DELETE /api/event-registrations/{id}
 *   recordAttendance  -> POST /api/events/{id}/attendance
 *   submitFeedback    -> POST /api/event-registrations/{id}/feedback
 *   issueCertificates -> POST /api/events/{id}/certificates
 * The server must repeat every check below; checks in the browser are for convenience only.
 */
export class EventError extends Error {}

const freshEvent = async (id: string) => {
  const e = await eventsApi.get(id);
  if (!e) throw new EventError('Event not found.');
  return e;
};
const freshReg = async (id: string) => {
  const r = await registrationsApi.get(id);
  if (!r) throw new EventError('Registration not found.');
  return r;
};
const regsOf = async (eventId: string) => (await registrationsApi.list()).filter((r) => r.eventId === eventId);

/* ---------------- Create / edit / delete ---------------- */

export const OTHER_VENUE = 'other';

export interface EventInput {
  title: string;
  description: string;
  category: string;
  department: string;
  date: string;
  startTime: string;
  endTime: string;
  hallId: string; // a hall id from HALLS, or OTHER_VENUE
  otherVenue: string;
  capacity: number;
  teamEvent: boolean;
}

async function validateEvent(input: EventInput, ignoreId?: string) {
  if (input.title.trim().length < 3) throw new EventError('Enter an event title (at least 3 characters).');
  if (input.description.trim().length < 10) throw new EventError('Enter a description (at least 10 characters).');
  if (!input.date) throw new EventError('Select the event date.');
  if (input.date < todayStr()) throw new EventError('Event date cannot be in the past.');
  if (!input.startTime || !input.endTime) throw new EventError('Select the start and end time.');
  if (input.endTime <= input.startTime) throw new EventError('End time must be after the start time.');
  if (!Number.isInteger(input.capacity) || input.capacity < 1) throw new EventError('Capacity must be a whole number of at least 1.');

  let venue = input.otherVenue.trim();
  let hallId: string | undefined;
  if (input.hallId !== OTHER_VENUE) {
    const hall = HALLS.find((h) => h.id === input.hallId);
    if (!hall) throw new EventError('Select a venue.');
    if (input.capacity > hall.capacity) throw new EventError(`${hall.name} holds ${hall.capacity} people. Reduce the capacity or choose another venue.`);
    const clash = findConflict(await hallBookingsApi.list(), hall.id, input.date, input.startTime, input.endTime);
    if (clash) throw new EventError(`${hall.name} is already booked ${clash.startTime}–${clash.endTime} on ${prettyDate(clash.date)} (${clash.purpose}). Choose another time or venue.`);
    // Another pending/approved event already planning the same hall and time is also a conflict.
    const events = await eventsApi.list();
    const rival = events.find(
      (e) => e.id !== ignoreId && e.hallId === hall.id && e.date === input.date && (e.status === 'pending' || e.status === 'approved') &&
        e.startTime < input.endTime && input.startTime < (e.endTime ?? e.startTime),
    );
    if (rival) throw new EventError(`Another event (${rival.title}) is already planned for ${hall.name} at that time.`);
    venue = hall.name;
    hallId = hall.id;
  } else if (venue.length < 3) {
    throw new EventError('Enter the venue name.');
  }
  return { venue, hallId };
}

export async function submitEvent(user: User, input: EventInput): Promise<CampusEvent> {
  if (!['super_admin', 'event_coordinator', 'faculty'].includes(user.role)) throw new EventError('You are not allowed to create events.');
  const { venue, hallId } = await validateEvent(input);
  const event = await eventsApi.create({
    title: input.title.trim(), description: input.description.trim(), category: input.category,
    date: input.date, startTime: input.startTime, endTime: input.endTime, venue, hallId,
    organizerId: user.id, organizerName: user.name, department: input.department,
    capacity: input.capacity, teamEvent: input.teamEvent, status: 'pending', createdAt: isoNow(), schedule: [],
  });
  await notify({ role: 'campus_admin' }, 'Event awaiting approval', `${user.name} submitted “${event.title}” on ${prettyDate(event.date)} at ${event.venue}.`);
  await notify({ userId: user.id }, 'Event submitted', `“${event.title}” was submitted for approval.`);
  return event;
}

export async function updateEvent(eventId: string, user: User, input: EventInput) {
  const event = await freshEvent(eventId);
  if (!canEditEvent(user, event)) throw new EventError('This event can no longer be edited (only pending or rejected events can be changed).');
  const { venue, hallId } = await validateEvent(input, eventId);
  const resubmitted = event.status === 'rejected';
  await eventsApi.update(eventId, {
    title: input.title.trim(), description: input.description.trim(), category: input.category,
    department: input.department, date: input.date, startTime: input.startTime, endTime: input.endTime,
    venue, hallId, capacity: input.capacity, teamEvent: input.teamEvent,
    status: 'pending', rejectReason: undefined,
  });
  if (resubmitted) {
    await notify({ role: 'campus_admin' }, 'Event resubmitted', `${user.name} resubmitted “${input.title.trim()}” for approval.`);
  }
  return resubmitted;
}

export async function deleteEvent(eventId: string, user: User) {
  const event = await freshEvent(eventId);
  if (!canManageEvent(user, event)) throw new EventError('You are not allowed to delete this event.');
  if (event.status === 'approved' || event.status === 'completed') throw new EventError('Approved or completed events cannot be deleted.');
  const regs = await regsOf(eventId);
  await Promise.all(regs.map((r) => registrationsApi.remove(r.id)));
  await eventsApi.remove(eventId);
}

/* ---------------- Approval (with Hall Booking integration) ---------------- */

export async function decideEvent(eventId: string, reviewer: User, decision: 'approved' | 'rejected', reason?: string) {
  if (reviewer.role !== 'super_admin' && reviewer.role !== 'campus_admin') throw new EventError('You are not allowed to approve or reject events.');
  const event = await freshEvent(eventId);
  if (event.status !== 'pending') throw new EventError('This event has already been decided.');

  if (decision === 'rejected') {
    if ((reason ?? '').trim().length < 3) throw new EventError('Please enter a reason for rejection.');
    await eventsApi.update(eventId, { status: 'rejected', rejectReason: reason!.trim() });
    await notify({ userId: event.organizerId }, 'Event rejected', `“${event.title}” was rejected by ${reviewer.name}: ${reason!.trim()}`);
    return;
  }

  let hallBookingId: string | undefined;
  if (event.hallId && event.endTime) {
    // Re-check at approval time so an event can never be confirmed on top of a confirmed booking.
    const clash = findConflict(await hallBookingsApi.list(), event.hallId, event.date, event.startTime, event.endTime);
    if (clash) throw new EventError(`Cannot approve: ${event.venue} is now booked ${clash.startTime}–${clash.endTime} on ${prettyDate(clash.date)} (${clash.purpose}). Reject the event or ask the organizer to change the venue or time.`);
    const booking = await hallBookingsApi.create({
      hallId: event.hallId, hallName: event.venue, date: event.date, startTime: event.startTime, endTime: event.endTime,
      purpose: `Event: ${event.title}`, requestedBy: event.organizerId, requestedByName: event.organizerName,
      department: event.department, status: 'approved', createdAt: isoNow(),
    });
    hallBookingId = booking.id;
  }
  await eventsApi.update(eventId, { status: 'approved', hallBookingId, rejectReason: undefined });
  await notify({ userId: event.organizerId }, 'Event approved', `“${event.title}” was approved by ${reviewer.name}.${hallBookingId ? ` ${event.venue} is now booked for it.` : ''}`);
}

export async function completeEvent(eventId: string, user: User) {
  const event = await freshEvent(eventId);
  if (!canManageEvent(user, event)) throw new EventError('You are not allowed to manage this event.');
  if (event.status !== 'approved') throw new EventError('Only approved events can be marked as completed.');
  await eventsApi.update(eventId, { status: 'completed' });
  const regs = await regsOf(eventId);
  await Promise.all(regs.filter((r) => r.attended).map((r) => notify({ userId: r.userId }, 'Event completed', `“${event.title}” is completed. You can now give feedback.`)));
}

/* ---------------- Schedule ---------------- */

export async function addScheduleItem(eventId: string, user: User, time: string, title: string) {
  const event = await freshEvent(eventId);
  if (!canManageEvent(user, event)) throw new EventError('You are not allowed to manage this event.');
  if (event.status === 'completed' || event.status === 'rejected') throw new EventError('The schedule cannot be changed for this event.');
  if (!time) throw new EventError('Select a time for the session.');
  if (event.endTime && (time < event.startTime || time >= event.endTime)) throw new EventError(`Session time must be within the event (${event.startTime}–${event.endTime}).`);
  if (title.trim().length < 3) throw new EventError('Enter a session title (at least 3 characters).');
  const item: ScheduleItem = { id: newId('s'), time, title: title.trim() };
  const schedule = [...(event.schedule ?? []), item].sort((a, b) => a.time.localeCompare(b.time));
  await eventsApi.update(eventId, { schedule });
  const regs = await regsOf(eventId);
  await Promise.all(regs.map((r) => notify({ userId: r.userId }, 'Event schedule updated', `A session “${item.title}” at ${time} was added to “${event.title}”.`)));
}

export async function removeScheduleItem(eventId: string, user: User, itemId: string) {
  const event = await freshEvent(eventId);
  if (!canManageEvent(user, event)) throw new EventError('You are not allowed to manage this event.');
  await eventsApi.update(eventId, { schedule: (event.schedule ?? []).filter((s) => s.id !== itemId) });
}

/* ---------------- Registration ---------------- */

async function assertCanRegister(event: CampusEvent, extra: number) {
  if (event.status !== 'approved') throw new EventError('Registration is open only for approved events.');
  if (event.date < todayStr()) throw new EventError('This event has already taken place.');
  const regs = await regsOf(event.id);
  if (regs.length + extra > event.capacity) throw new EventError(`Not enough seats left (${Math.max(0, event.capacity - regs.length)} available).`);
  return regs;
}

const uniqueCode = async () => {
  const used = new Set((await registrationsApi.list()).map((r) => regCode(r)));
  let c = randomCode();
  while (used.has(c)) c = randomCode();
  return c;
};

export async function registerIndividual(eventId: string, student: User) {
  if (student.role !== 'student') throw new EventError('Only students can register.');
  const event = await freshEvent(eventId);
  if (event.teamEvent) throw new EventError('This is a team event. Register as a team instead.');
  const regs = await assertCanRegister(event, 1);
  if (regs.some((r) => r.userId === student.id)) throw new EventError('You are already registered for this event.');
  const reg = await registrationsApi.create({
    eventId, userId: student.id, name: student.name, attended: false, certificateIssued: false,
    code: await uniqueCode(), registeredAt: isoNow(),
  });
  await notify({ userId: student.id }, 'Event registration confirmed', `You are registered for “${event.title}” on ${prettyDate(event.date)}. Your attendance code is ${regCode(reg)}.`);
  await notify({ userId: event.organizerId }, 'New event registration', `${student.name} registered for “${event.title}”.`);
}

export async function registerTeam(eventId: string, lead: User, teamName: string, memberIds: string[]) {
  if (lead.role !== 'student') throw new EventError('Only students can register.');
  const event = await freshEvent(eventId);
  if (!event.teamEvent) throw new EventError('This event is for individual registration.');
  const name = teamName.trim();
  if (name.length < 2) throw new EventError('Enter a team name (at least 2 characters).');
  const ids = [...new Set([lead.id, ...memberIds])];
  if (ids.length < TEAM_MIN || ids.length > TEAM_MAX) throw new EventError(`A team needs ${TEAM_MIN} to ${TEAM_MAX} members including you.`);

  const regs = await assertCanRegister(event, ids.length);
  if (regs.some((r) => r.teamName?.toLowerCase() === name.toLowerCase())) throw new EventError('That team name is already taken for this event.');
  const users = await usersApi.list();
  const members: User[] = [];
  for (const id of ids) {
    const u = users.find((x) => x.id === id);
    if (!u || u.role !== 'student' || !u.active) throw new EventError('Every team member must be an active student.');
    if (regs.some((r) => r.userId === id)) throw new EventError(`${u.name} is already registered for this event.`);
    members.push(u);
  }
  for (const m of members) {
    const reg = await registrationsApi.create({
      eventId, userId: m.id, name: m.name, teamName: name, teamLeader: m.id === lead.id,
      attended: false, certificateIssued: false, code: await uniqueCode(), registeredAt: isoNow(),
    });
    await notify({ userId: m.id }, 'Team registration confirmed', `Team “${name}” is registered for “${event.title}”. Your attendance code is ${regCode(reg)}.`);
  }
  await notify({ userId: event.organizerId }, 'New team registration', `Team “${name}” (${members.length} members) registered for “${event.title}”.`);
}

/** A student cancels their own registration; a team leader cancels the whole team. */
export async function cancelRegistration(regId: string, student: User) {
  const reg = await freshReg(regId);
  const event = await freshEvent(reg.eventId);
  if (reg.userId !== student.id) throw new EventError('You can only cancel your own registration.');
  if (event.status !== 'approved' || event.date < todayStr()) throw new EventError('Registration can no longer be cancelled for this event.');
  if (reg.attended) throw new EventError('Attendance has already been recorded.');
  if (reg.teamName) {
    if (!reg.teamLeader) throw new EventError('Only the team leader can cancel a team registration.');
    const team = (await regsOf(event.id)).filter((r) => r.teamName === reg.teamName);
    await Promise.all(team.map((r) => registrationsApi.remove(r.id)));
    await Promise.all(team.filter((r) => r.userId !== student.id).map((r) => notify({ userId: r.userId }, 'Team registration cancelled', `Team “${reg.teamName}” was cancelled by ${student.name} for “${event.title}”.`)));
  } else {
    await registrationsApi.remove(reg.id);
  }
}

export async function removeParticipant(regId: string, manager: User) {
  const reg = await freshReg(regId);
  const event = await freshEvent(reg.eventId);
  if (!canManageEvent(manager, event)) throw new EventError('You are not allowed to manage this event.');
  if (event.status === 'completed') throw new EventError('Participants cannot be removed from a completed event.');
  await registrationsApi.remove(regId);
  await notify({ userId: reg.userId }, 'Registration removed', `Your registration for “${event.title}” was removed by the organizer.`);
}

/* ---------------- Attendance (demo QR) ---------------- */

export async function recordAttendance(regId: string, manager: User) {
  const reg = await freshReg(regId);
  const event = await freshEvent(reg.eventId);
  if (!canManageEvent(manager, event)) throw new EventError('You are not allowed to record attendance for this event.');
  if (event.status !== 'approved' && event.status !== 'completed') throw new EventError('Attendance can only be recorded for approved events.');
  if (reg.attended) throw new EventError(`${reg.name} is already marked present.`);
  await registrationsApi.update(regId, { attended: true, attendedAt: isoNow() });
  await notify({ userId: reg.userId }, 'Attendance recorded', `Your attendance for “${event.title}” was recorded.`);
  return { reg, offDay: event.date !== todayStr() };
}

/** Demo QR flow: the organizer types or pastes the code shown under the participant's QR code. */
export async function recordAttendanceByCode(eventId: string, code: string, manager: User) {
  const c = code.trim().toUpperCase();
  if (c.length < 3) throw new EventError('Enter the attendance code shown under the QR code.');
  const regs = await regsOf(eventId);
  const reg = regs.find((r) => regCode(r).toUpperCase() === c);
  if (!reg) throw new EventError('Invalid code: no participant of this event has that attendance code.');
  return recordAttendance(reg.id, manager);
}

/* ---------------- Feedback and certificates ---------------- */

export async function submitFeedback(regId: string, student: User, rating: number, comment: string) {
  const reg = await freshReg(regId);
  const event = await freshEvent(reg.eventId);
  if (reg.userId !== student.id) throw new EventError('You can only give feedback on your own registration.');
  if (!reg.attended) throw new EventError('Feedback is open only to participants whose attendance was recorded.');
  if (event.status !== 'completed') throw new EventError('Feedback opens when the organizer marks the event as completed.');
  if (reg.feedbackRating) throw new EventError('You have already submitted feedback.');
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) throw new EventError('Select a rating from 1 to 5.');
  await registrationsApi.update(regId, { feedbackRating: rating, feedbackComment: comment.trim() || undefined });
  await notify({ userId: event.organizerId }, 'New event feedback', `${student.name} rated “${event.title}” ${rating}/5.`);
}

/** Issues demo certificate records for participants who attended a completed event. Returns how many were issued. */
export async function issueCertificates(eventId: string, manager: User, regIds?: string[]) {
  const event = await freshEvent(eventId);
  if (!canManageEvent(manager, event)) throw new EventError('You are not allowed to manage this event.');
  if (event.status !== 'completed') throw new EventError('Certificates can be issued after the event is marked as completed.');
  const targets = (await regsOf(eventId)).filter((r) => (!regIds || regIds.includes(r.id)) && r.attended && !r.certificateIssued);
  if (!targets.length) throw new EventError('No eligible participants: certificates need recorded attendance and are issued once.');
  for (const r of targets) {
    await registrationsApi.update(r.id, {
      certificateIssued: true, certificateId: `CF-CERT-${event.id.slice(-4).toUpperCase()}-${r.id.slice(-4).toUpperCase()}`, certificateIssuedAt: isoNow(),
    });
    await notify({ userId: r.userId }, 'Certificate issued', `Your certificate for “${event.title}” is available on the event page.`);
  }
  return targets.length;
}
