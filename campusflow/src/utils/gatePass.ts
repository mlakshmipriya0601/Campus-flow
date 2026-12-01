import type { GatePass, User, VerifyResult } from '../types';

export interface PassEvaluation {
  result: VerifyResult;
  message: string;
  next: 'exit' | 'return' | null;
}

const pad = (n: number) => String(n).padStart(2, '0');

/** Current local time in the format used by <input type="datetime-local">. */
export const nowLocalInput = (d = new Date()) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;

export const fmtLocal = (s?: string) =>
  s ? new Date(s).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—';

export const normalizeCode = (s: string) => s.trim().toUpperCase();

/** Next sequential demo pass code, e.g. CF-GP-0006. */
export function nextQrCode(passes: GatePass[]) {
  const max = passes.reduce((m, p) => {
    const n = Number(p.qrCode.replace(/\D/g, ''));
    return Number.isFinite(n) && n > m ? n : m;
  }, 0);
  return `CF-GP-${String(max + 1).padStart(4, '0')}`;
}

/** Time windows in datetime-local format compare correctly as strings. */
export const windowsOverlap = (aStart: string, aEnd: string, bStart: string, bEnd: string) =>
  aStart < bEnd && bStart < aEnd;

/** Passes that are still "live" for a student (used to block overlapping requests). */
export const isActiveStatus = (s: GatePass['status']) =>
  s === 'pending' || s === 'verified' || s === 'approved' || s === 'exited';

export const canCancel = (p: GatePass) => p.status === 'pending' || p.status === 'verified';

/** Admins review everything; HOD and faculty only their own department. */
export function canReviewPass(user: User, pass: GatePass) {
  if (user.role === 'super_admin' || user.role === 'campus_admin') return true;
  if (user.role === 'hod' || user.role === 'faculty') return user.department === pass.department;
  return false;
}

/**
 * DEMO validity check. It only looks at data stored in this browser — it is NOT secure authentication.
 * Real verification must be done by a server that signs and validates pass tokens.
 */
export function evaluatePass(pass: GatePass | undefined, now = new Date()): PassEvaluation {
  if (!pass) return { result: 'invalid', message: 'No gate pass matches this code.', next: null };
  switch (pass.status) {
    case 'pending':
    case 'verified':
      return { result: 'invalid', message: 'This pass has not been approved yet.', next: null };
    case 'rejected':
      return { result: 'invalid', message: 'This pass was rejected.', next: null };
    case 'cancelled':
      return { result: 'invalid', message: 'This pass was cancelled by the student.', next: null };
    case 'returned':
      return { result: 'used', message: 'Already used: the student has exited and returned.', next: null };
    case 'exited':
      return { result: 'valid', message: 'Student is outside campus. Ready to record return.', next: 'return' };
    case 'approved':
      if (now > new Date(pass.expectedReturn)) {
        return { result: 'expired', message: `Pass expired: the permitted window ended ${fmtLocal(pass.expectedReturn)}.`, next: null };
      }
      return { result: 'valid', message: 'Pass is approved and within its time window. Ready to record exit.', next: 'exit' };
    default:
      return { result: 'invalid', message: 'Unknown pass status.', next: null };
  }
}
