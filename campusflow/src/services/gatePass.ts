import type { GateLogAction, GatePass, User, VerifyResult } from '../types';
import { gateLogsApi, gatePassesApi, notify, usersApi } from './index';
import {
  canCancel, canReviewPass, evaluatePass, fmtLocal, isActiveStatus, nextQrCode, nowLocalInput,
  normalizeCode, windowsOverlap, type PassEvaluation,
} from '../utils/gatePass';
import { isoNow } from '../utils/date';

/**
 * Gate pass business rules. Today these run in the browser against localStorage.
 * Future Python REST mapping (planned, NOT implemented):
 *   submitGatePass  -> POST /api/gate-passes
 *   verifyStudent   -> POST /api/gate-passes/{id}/verify
 *   decideGatePass  -> POST /api/gate-passes/{id}/approve | /reject
 *   cancelGatePass  -> POST /api/gate-passes/{id}/cancel
 *   verifyCode      -> POST /api/gate-passes/verify-qr
 *   recordExit      -> POST /api/gate-passes/{id}/exit
 *   recordReturn    -> POST /api/gate-passes/{id}/return
 * The server must repeat every check below; checks in the browser are for convenience only.
 */
export class GatePassError extends Error {}

const fresh = async (id: string) => {
  const p = await gatePassesApi.get(id);
  if (!p) throw new GatePassError('Gate pass not found.');
  return p;
};

async function logAction(
  pass: GatePass | undefined, code: string, action: GateLogAction,
  result: VerifyResult, note: string, guard: User,
) {
  await gateLogsApi.create({
    passId: pass?.id, code, studentName: pass?.studentName, rollNo: pass?.rollNo,
    action, result, note, recordedBy: guard.name, createdAt: isoNow(),
  });
}

/* ---------------- Student ---------------- */

export interface GatePassInput { reason: string; expectedExit: string; expectedReturn: string }

export async function submitGatePass(student: User, input: GatePassInput): Promise<GatePass> {
  if (student.role !== 'student') throw new GatePassError('Only students can request gate passes.');
  const reason = input.reason.trim();
  if (reason.length < 5) throw new GatePassError('Please describe the reason (at least 5 characters).');
  if (!input.expectedExit || !input.expectedReturn) throw new GatePassError('Select both exit and return date and time.');
  if (input.expectedExit < nowLocalInput()) throw new GatePassError('Expected exit cannot be in the past.');
  if (input.expectedReturn <= input.expectedExit) throw new GatePassError('Expected return must be after the expected exit.');

  const all = await gatePassesApi.list();
  const clash = all.find(
    (p) => p.studentId === student.id && isActiveStatus(p.status) && windowsOverlap(input.expectedExit, input.expectedReturn, p.expectedExit, p.expectedReturn),
  );
  if (clash) throw new GatePassError(`You already have an active pass (${clash.qrCode}) that overlaps this time.`);

  const pass = await gatePassesApi.create({
    studentId: student.id, studentName: student.name, rollNo: student.studentId ?? '',
    department: student.department, reason, expectedExit: input.expectedExit,
    expectedReturn: input.expectedReturn, status: 'pending', qrCode: nextQrCode(all), createdAt: isoNow(),
  });

  await notify({ userId: student.id }, 'Gate pass submitted', `Request ${pass.qrCode} for ${fmtLocal(pass.expectedExit)} is awaiting approval.`);
  const hods = (await usersApi.list()).filter((u) => u.role === 'hod' && u.active && u.department === student.department);
  await Promise.all(hods.map((h) => notify({ userId: h.id }, 'New gate pass request', `${student.name} (${pass.rollNo}) requested a gate pass: ${reason}`)));
  await notify({ role: 'campus_admin' }, 'New gate pass request', `${student.name} (${pass.rollNo}, ${student.department}) requested a gate pass.`);
  return pass;
}

export async function cancelGatePass(passId: string, student: User) {
  const pass = await fresh(passId);
  if (pass.studentId !== student.id) throw new GatePassError('You can only cancel your own gate passes.');
  if (!canCancel(pass)) throw new GatePassError('Only pending requests can be cancelled.');
  await gatePassesApi.update(pass.id, { status: 'cancelled' });
}

/* ---------------- Staff ---------------- */

export async function verifyStudent(passId: string, reviewer: User) {
  const pass = await fresh(passId);
  if (!canReviewPass(reviewer, pass)) throw new GatePassError('You are not allowed to review this request.');
  if (pass.status !== 'pending') throw new GatePassError('Only pending requests can be verified.');
  await gatePassesApi.update(pass.id, { status: 'verified' });
  await notify({ userId: pass.studentId }, 'Gate pass verified', `${reviewer.name} verified your request ${pass.qrCode}. Approval is pending.`);
}

export async function decideGatePass(passId: string, reviewer: User, decision: 'approved' | 'rejected', reason?: string) {
  const pass = await fresh(passId);
  if (!canReviewPass(reviewer, pass)) throw new GatePassError('You are not allowed to review this request.');
  if (pass.status !== 'pending' && pass.status !== 'verified') throw new GatePassError('This request has already been decided or cancelled.');
  if (decision === 'rejected' && (reason ?? '').trim().length < 3) throw new GatePassError('Please enter a reason for rejection.');

  await gatePassesApi.update(pass.id, { status: decision, remarks: decision === 'rejected' ? reason!.trim() : undefined });
  if (decision === 'approved') {
    await notify({ userId: pass.studentId }, 'Gate pass approved', `Your gate pass ${pass.qrCode} for ${fmtLocal(pass.expectedExit)} was approved by ${reviewer.name}. Open it to see your QR code.`);
  } else {
    await notify({ userId: pass.studentId }, 'Gate pass rejected', `Your gate pass ${pass.qrCode} was rejected by ${reviewer.name}: ${reason!.trim()}`);
  }
}

/* ---------------- Security ---------------- */

/** Looks a code up and records the verification attempt. */
export async function verifyCode(code: string, guard: User): Promise<{ pass?: GatePass; evaluation: PassEvaluation }> {
  const c = normalizeCode(code);
  const pass = (await gatePassesApi.list()).find((p) => p.qrCode.toUpperCase() === c);
  const evaluation = evaluatePass(pass);
  await logAction(pass, c, 'verify', evaluation.result, evaluation.message, guard);
  return { pass, evaluation };
}

export async function recordExit(passId: string, guard: User) {
  const pass = await fresh(passId);
  const ev = evaluatePass(pass);
  const refuse = async (result: VerifyResult, message: string): Promise<never> => {
    await logAction(pass, pass.qrCode, 'exit', result, `Exit refused: ${message}`, guard);
    throw new GatePassError(message);
  };
  if (pass.status === 'exited' || pass.status === 'returned') return refuse('used', 'Exit has already been recorded for this pass.');
  if (ev.result !== 'valid' || ev.next !== 'exit') return refuse(ev.result, ev.message);

  await gatePassesApi.update(pass.id, { status: 'exited', actualExit: isoNow() });
  await logAction(pass, pass.qrCode, 'exit', 'valid', 'Exit recorded.', guard);
  await notify({ userId: pass.studentId }, 'Exit recorded', `Your exit on pass ${pass.qrCode} was recorded by security at ${fmtLocal(isoNow())}. Please return by ${fmtLocal(pass.expectedReturn)}.`);
}

export async function recordReturn(passId: string, guard: User) {
  const pass = await fresh(passId);
  const refuse = async (result: VerifyResult, message: string): Promise<never> => {
    await logAction(pass, pass.qrCode, 'return', result, `Return refused: ${message}`, guard);
    throw new GatePassError(message);
  };
  if (pass.status === 'returned') return refuse('used', 'Return has already been recorded for this pass.');
  if (pass.status !== 'exited') return refuse(evaluatePass(pass).result === 'valid' ? 'invalid' : evaluatePass(pass).result, 'The student has not been recorded as exited yet.');

  const late = new Date() > new Date(pass.expectedReturn);
  await gatePassesApi.update(pass.id, { status: 'returned', actualReturn: isoNow() });
  await logAction(pass, pass.qrCode, 'return', 'valid', late ? 'Return recorded (after the expected return time).' : 'Return recorded.', guard);
  await notify({ userId: pass.studentId }, 'Return recorded', `Your return on pass ${pass.qrCode} was recorded at ${fmtLocal(isoNow())}${late ? ' (after the expected return time)' : ''}.`);
}
