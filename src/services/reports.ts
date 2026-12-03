import { latecomersApi, hallBookingsApi, gatePassesApi, gateLogsApi, eventsApi, registrationsApi, complaintsApi, usersApi } from './index';
import { COMPLAINT_STATUSES, isPending } from '../utils/complaints';
import { todayStr } from '../utils/date';

/** Future: GET /api/reports/latecomers and /api/reports/hall-bookings (computed server-side). */
export const reportsApi = {
  async latecomerSummary(department?: string) {
    const all = (await latecomersApi.list()).filter((l) => !department || l.department === department);
    const byDept: Record<string, number> = {};
    all.forEach((l) => (byDept[l.department] = (byDept[l.department] ?? 0) + 1));
    return {
      total: all.length,
      today: all.filter((l) => l.date === todayStr()).length,
      idPending: all.filter((l) => l.idCollected && !l.idReturned).length,
      byDept,
    };
  },
  /** Future: GET /api/reports/gate-passes */
  async gatePassSummary(department?: string) {
    const passes = (await gatePassesApi.list()).filter((p) => !department || p.department === department);
    const logs = await gateLogsApi.list();
    const today = todayStr();
    const byStatus: Record<string, number> = { pending: 0, verified: 0, approved: 0, rejected: 0, cancelled: 0, exited: 0, returned: 0 };
    const byDept: Record<string, number> = {};
    passes.forEach((p) => {
      byStatus[p.status] += 1;
      byDept[p.department] = (byDept[p.department] ?? 0) + 1;
    });
    const ids = new Set(passes.map((p) => p.id));
    const scopedLogs = logs.filter((l) => !department || (l.passId && ids.has(l.passId)));
    const verifications: Record<string, number> = { valid: 0, invalid: 0, expired: 0, used: 0 };
    scopedLogs.filter((l) => l.action === 'verify').forEach((l) => (verifications[l.result] += 1));
    return {
      total: passes.length,
      byStatus,
      byDept,
      verifications,
      exitsToday: passes.filter((p) => p.actualExit?.slice(0, 10) === today).length,
      returnsToday: passes.filter((p) => p.actualReturn?.slice(0, 10) === today).length,
    };
  },
  /** Future: GET /api/reports/events */
  async eventSummary(department?: string) {
    const events = (await eventsApi.list()).filter((e) => !department || e.department === department);
    const ids = new Set(events.map((e) => e.id));
    const regs = (await registrationsApi.list()).filter((r) => ids.has(r.eventId));
    const byStatus: Record<string, number> = { pending: 0, approved: 0, rejected: 0, completed: 0 };
    events.forEach((e) => (byStatus[e.status] += 1));
    const rated = regs.filter((r) => typeof r.feedbackRating === 'number');
    const rows = events.map((e) => {
      const er = regs.filter((r) => r.eventId === e.id);
      const ratings = er.filter((r) => typeof r.feedbackRating === 'number');
      return {
        event: e,
        registrations: er.length,
        attended: er.filter((r) => r.attended).length,
        certificates: er.filter((r) => r.certificateIssued).length,
        feedbackCount: ratings.length,
        avgRating: ratings.length ? ratings.reduce((s, r) => s + (r.feedbackRating ?? 0), 0) / ratings.length : null,
      };
    });
    return {
      total: events.length,
      byStatus,
      registrations: regs.length,
      attended: regs.filter((r) => r.attended).length,
      certificates: regs.filter((r) => r.certificateIssued).length,
      avgRating: rated.length ? rated.reduce((s, r) => s + (r.feedbackRating ?? 0), 0) / rated.length : null,
      rows,
    };
  },
  /** Future: GET /api/reports/complaints */
  async complaintSummary(department?: string) {
    const all = (await complaintsApi.list()).filter((c) => !department || c.department === department);
    const tally = (key: (c: (typeof all)[number]) => string) => {
      const out: Record<string, number> = {};
      all.forEach((c) => (out[key(c)] = (out[key(c)] ?? 0) + 1));
      return out;
    };
    const byStatus: Record<string, number> = Object.fromEntries(COMPLAINT_STATUSES.map((s) => [s, 0]));
    all.forEach((c) => (byStatus[c.status] = (byStatus[c.status] ?? 0) + 1));
    const staff = (await usersApi.list()).filter((u) => u.role === 'maintenance').map((u) => {
      const mine = all.filter((c) => c.assignedTo === u.id);
      return {
        id: u.id, name: u.name, active: u.active,
        assigned: mine.length,
        working: mine.filter((c) => c.status === 'assigned' || c.status === 'in_progress').length,
        awaitingReview: mine.filter((c) => c.status === 'resolved').length,
        completed: mine.filter((c) => c.status === 'closed').length,
      };
    });
    return {
      total: all.length,
      pending: all.filter((c) => isPending(c.status)).length, // submitted, under review or assigned
      inProgress: byStatus.in_progress,
      resolved: byStatus.resolved,
      closed: byStatus.closed,
      rejected: byStatus.rejected,
      byStatus,
      byDepartment: tally((c) => c.department),
      byCategory: tally((c) => c.category),
      byPriority: tally((c) => c.priority),
      staff,
    };
  },
  async hallSummary() {
    const all = await hallBookingsApi.list();
    const counts: Record<string, number> = { pending: 0, approved: 0, rejected: 0, cancelled: 0 };
    all.forEach((b) => (counts[b.status] += 1));
    return counts;
  },
};
