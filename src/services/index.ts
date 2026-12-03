import type {
  AppNotification, CampusEvent, Classroom, Complaint, EventRegistration, GateLog, GatePass,
  HallBooking, Latecomer, OnDuty, Role, User,
} from '../types';
import {
  seedClassrooms, seedComplaints, seedEvents, seedGateLogs, seedGatePasses, seedHallBookings, seedLatecomers,
  seedNotifications, seedOnDuty, seedRegistrations, seedUsers,
} from '../data/seed';
import { createCollection } from './collection';
import { isoNow } from '../utils/date';

/**
 * Future Python REST mapping (planned, NOT implemented):
 *   usersApi          -> /api/users
 *   latecomersApi     -> /api/latecomers
 *   classroomsApi     -> /api/classrooms
 *   hallBookingsApi   -> /api/hall-bookings
 *   gatePassesApi     -> /api/gate-passes
 *   gateLogsApi       -> /api/gate-logs
 *   onDutyApi         -> /api/on-duty
 *   eventsApi         -> /api/events
 *   registrationsApi  -> /api/event-registrations
 *   complaintsApi     -> /api/complaints
 *   notificationsApi  -> /api/notifications
 */
export const usersApi = createCollection<User>('users', seedUsers);
export const latecomersApi = createCollection<Latecomer>('latecomers', seedLatecomers);
export const classroomsApi = createCollection<Classroom>('classrooms', seedClassrooms);
export const hallBookingsApi = createCollection<HallBooking>('hallBookings', seedHallBookings);
export const gatePassesApi = createCollection<GatePass>('gatePasses', seedGatePasses);
export const gateLogsApi = createCollection<GateLog>('gateLogs', seedGateLogs);
export const onDutyApi =createCollection<OnDuty>('onDuty', seedOnDuty);
export const eventsApi = createCollection<CampusEvent>('events', seedEvents);
export const registrationsApi = createCollection<EventRegistration>('registrations', seedRegistrations);
export const complaintsApi = createCollection<Complaint>('complaints', seedComplaints);
export const notificationsApi = createCollection<AppNotification>('notifications', seedNotifications);

/** Create a notification for one user or for everyone holding a role. */
export function notify(target: { userId?: string; role?: Role }, title: string, message: string) {
  return notificationsApi.create({ ...target, title, message, createdAt: isoNow(), read: false });
}
