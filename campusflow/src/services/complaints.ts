import type { Complaint, ComplaintPriority, ComplaintStatus, User } from '../types';
import { complaintsApi, notify, usersApi } from './index';
import { newId } from './collection';
import { COMPLAINT_CATEGORIES } from '../data/constants';
import { MAX_PHOTOS } from '../utils/image';
import {
  COMPLAINT_STATUS_LABELS, PRIORITIES, canReviewComplaint, complaintCode, historyOf, isAssignee, isOwner,
} from '../utils/complaints';
import { isoNow } from '../utils/date';

/**
 * Complaint business rules and status workflow. Today these run in the browser against localStorage.
 * Future Python REST mapping (planned, NOT implemented):
 *   submitComplaint / updateComplaint -> POST /api/complaints, PUT /api/complaints/{id}
 *   startReview / rejectComplaint     -> POST /api/complaints/{id}/review | /reject
 *   assignComplaint                   -> POST /api/complaints/{id}/assign
 *   changePriority                    -> PATCH /api/complaints/{id}/priority
 *   startWork / addProgressNote       -> POST /api/complaints/{id}/start | /progress
 *   submitResolution                  -> POST /api/complaints/{id}/resolution
 *   closeComplaint / reopenComplaint  -> POST /api/complaints/{id}/close | /reopen
 * Photos would be uploaded as files (multipart) and stored by the server. The server must repeat every check below.
 *
 * Workflow:  Submitted -> Under review -> Assigned -> In progress -> Resolved (awaiting review) -> Closed
 *            Submitted / Under review -> Rejected;  Resolved -> In progress (reopened by a reviewer)
 */
export class ComplaintError extends Error {}

const fresh = async (id: string) => {
  const c = await complaintsApi.get(id);
  if (!c) throw new ComplaintError('Complaint not found.');
  return c;
};

/** localStorage is limited to a few MB; photos are what usually fills it. */
function storageError(e: unknown): unknown {
  if (e instanceof DOMException && (e.name === 'QuotaExceededError' || e.code === 22)) {
    return new ComplaintError('Browser storage is full. Remove some photos, or reset the demo data in Settings, then try again.');
  }
  return e;
}

async function save(id: string, patch: Partial<Complaint>, status: ComplaintStatus, note: string, by: User) {
  const current = await fresh(id);
  const history = [...historyOf(current), { id: newId('h'), status, note, byName: by.name, at: isoNow() }];
  try {
    return await complaintsApi.update(id, { ...patch, status, history, updatedAt: isoNow() });
  } catch (e) {
    throw storageError(e);
  }
}

async function deptHods(department: string) {
  return (await usersApi.list()).filter((u) => u.role === 'hod' && u.active && u.department === department);
}

/** Notifies the submitter and the assigned maintenance staff (except the person who made the change). */
async function tell(c: Complaint, actor: User, title: string, message: string, extraUserIds: string[] = []) {
  const ids = new Set<string>([c.raisedBy, ...(c.assignedTo ? [c.assignedTo] : []), ...extraUserIds]);
  ids.delete(actor.id);
  await Promise.all([...ids].map((id) => notify({ userId: id }, title, message)));
}

/** Tells everyone who reviews complaints: Campus Administrators and the department HOD(s). */
async function tellReviewers(c: Complaint, actor: User, title: string, message: string) {
  await notify({ role: 'campus_admin' }, title, message);
  const hods = (await deptHods(c.department)).filter((h) => h.id !== actor.id);
  await Promise.all(hods.map((h) => notify({ userId: h.id }, title, message)));
}

const assertReviewer = (user: User, c: Complaint) => {
  if (!canReviewComplaint(user, c)) throw new ComplaintError('You are not allowed to manage this complaint.');
};
const assertStatus = (c: Complaint, allowed: ComplaintStatus[], action: string) => {
  if (!allowed.includes(c.status)) throw new ComplaintError(`You cannot ${action} a complaint that is “${COMPLAINT_STATUS_LABELS[c.status]}”.`);
};
const needNote = (text: string, min: number, what: string) => {
  if (text.trim().length < min) throw new ComplaintError(`Please enter ${what} (at least ${min} characters).`);
  return text.trim();
};

/* ---------------- Registration (Faculty / Staff) ---------------- */

export interface ComplaintInput {
  title: string;
  description: string;
  category: string;
  department: string;
  location: string;
  priority: ComplaintPriority;
  photos: string[];
}

function validate(input: ComplaintInput) {
  if (input.title.trim().length < 5) throw new ComplaintError('Enter a complaint title (at least 5 characters).');
  if (input.description.trim().length < 10) throw new ComplaintError('Enter a detailed description (at least 10 characters).');
  if (!COMPLAINT_CATEGORIES.includes(input.category)) throw new ComplaintError('Select a category.');
  if (!input.department) throw new ComplaintError('Select a department.');
  if (input.location.trim().length < 2) throw new ComplaintError('Enter the location or room number.');
  if (!PRIORITIES.includes(input.priority)) throw new ComplaintError('Select a priority.');
  if (input.photos.length > MAX_PHOTOS) throw new ComplaintError(`You can attach at most ${MAX_PHOTOS} photos.`);
  if (input.photos.some((p) => !p.startsWith('data:image/'))) throw new ComplaintError('One of the photos is not a valid image.');
}

export async function submitComplaint(user: User, input: ComplaintInput): Promise<Complaint> {
  if (user.role !== 'faculty') throw new ComplaintError('Only Faculty / Staff can register complaints.');
  validate(input);
  let c: Complaint;
  try {
    c = await complaintsApi.create({
      title: input.title.trim(), description: input.description.trim(), category: input.category,
      department: input.department, priority: input.priority, status: 'open',
      raisedBy: user.id, raisedByName: user.name, location: input.location.trim(),
      photos: input.photos, createdAt: isoNow(), updatedAt: isoNow(),
      history: [{ id: newId('h'), status: 'open', note: 'Complaint submitted', byName: user.name, at: isoNow() }],
    });
  } catch (e) {
    throw storageError(e);
  }
  await notify({ userId: user.id }, 'Complaint submitted', `${complaintCode(c)} “${c.title}” was submitted.`);
  await tellReviewers(c, user, 'New complaint', `${user.name} reported “${c.title}” (${c.category}, ${c.priority} priority) in ${c.department}.`);
  return c;
}

/** The submitter may correct a complaint until a reviewer has started working on it. */
export async function updateComplaint(id: string, user: User, input: ComplaintInput) {
  const c = await fresh(id);
  if (!isOwner(user, c)) throw new ComplaintError('You can only edit your own complaints.');
  assertStatus(c, ['open'], 'edit');
  validate(input);
  await save(id, {
    title: input.title.trim(), description: input.description.trim(), category: input.category,
    department: input.department, priority: input.priority, location: input.location.trim(), photos: input.photos,
  }, 'open', 'Complaint details updated by the submitter', user);
}

/* ---------------- Review and assignment (Super Admin, Campus Administrator, HOD of the department) ---------------- */

export async function startReview(id: string, reviewer: User) {
  const c = await fresh(id);
  assertReviewer(reviewer, c);
  assertStatus(c, ['open'], 'start reviewing');
  const u = await save(id, {}, 'under_review', `Review started by ${reviewer.name}`, reviewer);
  await tell(u, reviewer, 'Complaint under review', `${complaintCode(u)} “${u.title}” is now under review.`);
}

export async function assignComplaint(id: string, reviewer: User, maintenanceId: string, note = '') {
  const c = await fresh(id);
  assertReviewer(reviewer, c);
  assertStatus(c, ['open', 'under_review', 'assigned', 'in_progress'], 'assign');
  const staff = await usersApi.get(maintenanceId);
  if (!staff || staff.role !== 'maintenance' || !staff.active) throw new ComplaintError('Select an active Maintenance Staff member.');
  if (c.assignedTo === staff.id && c.status === 'assigned') throw new ComplaintError(`Already assigned to ${staff.name}.`);
  const previous = c.assignedTo && c.assignedTo !== staff.id ? c.assignedTo : undefined;
  const u = await save(id, { assignedTo: staff.id, assignedToName: staff.name }, 'assigned',
    `${previous ? 'Reassigned' : 'Assigned'} to ${staff.name} by ${reviewer.name}${note.trim() ? ` — ${note.trim()}` : ''}`, reviewer);
  await notify({ userId: staff.id }, 'Complaint assigned to you', `${complaintCode(u)} “${u.title}” (${u.priority} priority, ${u.location ?? u.department}).`);
  if (previous) await notify({ userId: previous }, 'Complaint reassigned', `${complaintCode(u)} “${u.title}” was reassigned to ${staff.name}.`);
  await tell({ ...u, assignedTo: undefined }, reviewer, 'Complaint assigned', `${complaintCode(u)} “${u.title}” was assigned to ${staff.name}.`);
}

export async function changePriority(id: string, reviewer: User, priority: ComplaintPriority) {
  const c = await fresh(id);
  assertReviewer(reviewer, c);
  assertStatus(c, ['open', 'under_review', 'assigned', 'in_progress', 'resolved'], 'change the priority of');
  if (!PRIORITIES.includes(priority)) throw new ComplaintError('Select a priority.');
  if (priority === c.priority) throw new ComplaintError('That is already the current priority.');
  const u = await save(id, { priority }, c.status, `Priority changed from ${c.priority} to ${priority} by ${reviewer.name}`, reviewer);
  await tell(u, reviewer, 'Complaint priority changed', `${complaintCode(u)} “${u.title}” is now ${priority} priority.`);
}

export async function rejectComplaint(id: string, reviewer: User, reason: string) {
  const c = await fresh(id);
  assertReviewer(reviewer, c);
  assertStatus(c, ['open', 'under_review'], 'reject');
  const r = needNote(reason, 3, 'a reason for rejection');
  const u = await save(id, { rejectReason: r }, 'rejected', `Rejected by ${reviewer.name}: ${r}`, reviewer);
  await tell(u, reviewer, 'Complaint rejected', `${complaintCode(u)} “${u.title}” was rejected: ${r}`);
}

export async function closeComplaint(id: string, reviewer: User, note = '') {
  const c = await fresh(id);
  assertReviewer(reviewer, c);
  assertStatus(c, ['resolved'], 'close');
  const u = await save(id, {}, 'closed', `Resolution accepted and complaint closed by ${reviewer.name}${note.trim() ? ` — ${note.trim()}` : ''}`, reviewer);
  await tell(u, reviewer, 'Complaint closed', `${complaintCode(u)} “${u.title}” was resolved and closed.`);
}

/** Sends a resolved complaint back to maintenance when the fix was not accepted. */
export async function reopenComplaint(id: string, reviewer: User, reason: string) {
  const c = await fresh(id);
  assertReviewer(reviewer, c);
  assertStatus(c, ['resolved'], 'reopen');
  const r = needNote(reason, 3, 'a reason for reopening');
  const u = await save(id, {}, 'in_progress', `Resolution not accepted by ${reviewer.name}: ${r}`, reviewer);
  await tell(u, reviewer, 'Complaint reopened', `${complaintCode(u)} “${u.title}” needs more work: ${r}`);
}

/* ---------------- Maintenance Staff (assigned complaints only) ---------------- */

const assertAssignee = (user: User, c: Complaint) => {
  if (!isAssignee(user, c)) throw new ComplaintError('This complaint is not assigned to you.');
};

export async function startWork(id: string, staff: User) {
  const c = await fresh(id);
  assertAssignee(staff, c);
  assertStatus(c, ['assigned'], 'start work on');
  const u = await save(id, {}, 'in_progress', `Work started by ${staff.name}`, staff);
  await tell(u, staff, 'Work started', `${staff.name} started work on ${complaintCode(u)} “${u.title}”.`);
}

export async function addProgressNote(id: string, staff: User, note: string) {
  const c = await fresh(id);
  assertAssignee(staff, c);
  assertStatus(c, ['in_progress'], 'add a progress update to');
  const n = needNote(note, 3, 'a progress update');
  const u = await save(id, {}, 'in_progress', `Progress update: ${n}`, staff);
  await tell(u, staff, 'Complaint progress update', `${complaintCode(u)} “${u.title}”: ${n}`);
}

export async function submitResolution(id: string, staff: User, notes: string) {
  const c = await fresh(id);
  assertAssignee(staff, c);
  assertStatus(c, ['in_progress'], 'submit a resolution for');
  const n = needNote(notes, 10, 'resolution notes');
  const u = await save(id, { resolution: n }, 'resolved', `Resolution submitted by ${staff.name}: ${n}`, staff);
  await tell(u, staff, 'Resolution submitted', `${complaintCode(u)} “${u.title}” was marked resolved by ${staff.name}. It is awaiting review.`);
  await tellReviewers(u, staff, 'Resolution awaiting review', `${complaintCode(u)} “${u.title}” was resolved by ${staff.name} and needs review.`);
}
