import type { Role } from '../types';

export type Action =
  | 'latecomer.write'
  | 'classroom.write'
  | 'hall.request'
  | 'hall.approve'
  | 'user.manage'
  | 'settings.manage'
  | 'gatepass.request'
  | 'gatepass.review'
  | 'gatepass.verify'
  | 'event.create'
  | 'event.approve'
  | 'event.register'
  | 'complaint.create'
  | 'complaint.review'
  | 'complaint.work';

const MAP: Record<Action, Role[]> = {
  'latecomer.write': ['super_admin', 'campus_admin'],
  'classroom.write': ['super_admin', 'campus_admin'],
  'hall.request': ['faculty', 'hod', 'event_coordinator', 'campus_admin'],
  'hall.approve': ['super_admin', 'campus_admin'],
  'user.manage': ['super_admin'],
  'settings.manage': ['super_admin'],
  'gatepass.request': ['student'],
  'gatepass.review': ['super_admin', 'campus_admin', 'hod', 'faculty'],
  'gatepass.verify': ['security'],
  'event.create': ['super_admin', 'event_coordinator', 'faculty'],
  'event.approve': ['super_admin', 'campus_admin'],
  'event.register': ['student'],
  'complaint.create': ['faculty'],
  'complaint.review': ['super_admin', 'campus_admin', 'hod'], // HOD is limited to their department (see utils/complaints.ts)
  'complaint.work': ['maintenance'],
};

export const can = (role: Role, action: Action) => MAP[action].includes(role);
