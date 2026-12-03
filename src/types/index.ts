export type Role =
  | 'super_admin'
  | 'campus_admin'
  | 'hod'
  | 'faculty'
  | 'student'
  | 'security'
  | 'maintenance'
  | 'event_coordinator';

export const ROLE_LABELS: Record<Role, string> = {
  super_admin: 'Super Admin',
  campus_admin: 'Campus Administrator',
  hod: 'HOD',
  faculty: 'Faculty / Staff',
  student: 'Student',
  security: 'Security Personnel',
  maintenance: 'Maintenance Staff',
  event_coordinator: 'Event Coordinator',
};

export const ROLE_DESCRIPTIONS: Record<Role, string> = {
  super_admin: 'Application-wide management, users and settings',
  campus_admin: 'Monitor operations and approve requests',
  hod: 'Department-level monitoring and approvals',
  faculty: 'Submit requests, hall bookings and complaints',
  student: 'Gate passes, on-duty requests, event registration',
  security: 'Gate pass verification and entry/exit tracking',
  maintenance: 'Resolve assigned complaints',
  event_coordinator: 'Manage events, registrations and attendance',
};

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  department: string;
  studentId?: string;
  phone?: string;
  active: boolean;
}

export type RequestStatus = 'pending' | 'approved' | 'rejected' | 'cancelled';

export interface Latecomer {
  id: string;
  studentName: string;
  studentId: string;
  department: string;
  date: string; // YYYY-MM-DD
  arrivalTime: string; // HH:mm
  reason: string;
  idCollected: boolean;
  idReturned: boolean;
  recordedBy: string;
}

export type RoomType = 'Classroom' | 'Laboratory';
export type RoomStatus = 'available' | 'occupied' | 'maintenance';

export interface Classroom {
  id: string;
  roomNumber: string;
  name: string;
  type: RoomType;
  floor: string;
  capacity: number;
  facilities: string[];
  status: RoomStatus;
  notes?: string;
}

export interface Hall {
  id: string;
  name: string;
  capacity: number;
}

export interface HallBooking {
  id: string;
  hallId: string;
  hallName: string;
  date: string;
  startTime: string;
  endTime: string;
  purpose: string;
  requestedBy: string; // user id
  requestedByName: string;
  department: string;
  status: RequestStatus;
  remarks?: string;
  createdAt: string; // ISO
}

export type GatePassStatus = 'pending' | 'verified' | 'approved' | 'rejected' | 'cancelled' | 'exited' | 'returned';

export type VerifyResult = 'valid' | 'invalid' | 'expired' | 'used';
export type GateLogAction = 'verify' | 'exit' | 'return';

/** One security action (verification attempt, exit or return). DEMO record, not a secure audit trail. */
export interface GateLog {
  id: string;
  passId?: string;
  code: string;
  studentName?: string;
  rollNo?: string;
  action: GateLogAction;
  result: VerifyResult;
  note: string;
  recordedBy: string;
  createdAt: string; // ISO
}

export interface GatePass {
  id: string;
  studentId: string; // user id
  studentName: string;
  rollNo: string;
  department: string;
  reason: string;
  expectedExit: string; // datetime-local
  expectedReturn: string;
  status: GatePassStatus;
  qrCode: string;
  actualExit?: string; // ISO
  actualReturn?: string; // ISO
  remarks?: string;
  createdAt: string;
}

export interface OnDuty {
  id: string;
  studentId: string;
  studentName: string;
  department: string;
  purpose: string;
  date: string;
  status: RequestStatus;
}

export type EventStatus = 'pending' | 'approved' | 'rejected' | 'completed';

export interface CampusEvent {
  id: string;
  title: string;
  description: string;
  category: string;
  date: string;
  startTime: string;
  venue: string;
  organizerId: string;
  organizerName: string;
  department: string;
  capacity: number;
  teamEvent: boolean;
  status: EventStatus;
  createdAt: string;
  // Added in Stage 3B (optional so older demo records stay valid)
  endTime?: string;
  hallId?: string; // set when the venue is a bookable hall
  hallBookingId?: string; // created automatically when the event is approved
  rejectReason?: string;
  schedule?: ScheduleItem[];
}

export interface ScheduleItem {
  id: string;
  time: string; // HH:mm
  title: string;
}

export interface EventRegistration {
  id: string;
  eventId: string;
  userId: string;
  name: string;
  teamName?: string;
  attended: boolean;
  feedbackRating?: number;
  certificateIssued: boolean;
  // Added in Stage 3B
  code?: string; // demo QR attendance code; older records fall back to a code derived from the id
  teamLeader?: boolean;
  registeredAt?: string;
  attendedAt?: string;
  feedbackComment?: string;
  certificateId?: string;
  certificateIssuedAt?: string;
}

export type ComplaintPriority = 'low' | 'medium' | 'high' | 'critical';
/** 'open' is shown as "Submitted"; 'resolved' means resolution submitted and awaiting review. */
export type ComplaintStatus = 'open' | 'under_review' | 'assigned' | 'in_progress' | 'resolved' | 'closed' | 'rejected';

export interface ComplaintHistoryEntry {
  id: string;
  status: ComplaintStatus;
  note: string;
  byName: string;
  at: string; // ISO
}

export interface Complaint {
  id: string;
  title: string;
  description: string;
  category: string;
  department: string;
  priority: ComplaintPriority;
  status: ComplaintStatus;
  raisedBy: string;
  raisedByName: string;
  assignedTo?: string;
  assignedToName?: string;
  photo?: string; // data URL (legacy single photo from the seed data)
  resolution?: string;
  createdAt: string;
  // Added in Stage 3C (optional so older demo records stay valid)
  location?: string;
  photos?: string[]; // compressed data URLs stored in this browser only
  updatedAt?: string;
  history?: ComplaintHistoryEntry[];
  rejectReason?: string;
}

export interface AppNotification {
  id: string;
  userId?: string;
  role?: Role;
  title: string;
  message: string;
  createdAt: string;
  read: boolean;
}

export interface Settings {
  campusName: string;
  lateAfterTime: string;
  repeatThreshold: number;
}
