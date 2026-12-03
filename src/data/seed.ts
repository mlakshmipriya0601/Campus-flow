import type {
  AppNotification, CampusEvent, Classroom, Complaint, EventRegistration, GatePass,
  GateLog, HallBooking, Latecomer, OnDuty, User,
} from '../types';
import { isoNow, offsetDate } from '../utils/date';

// ---- DEMO DATA ONLY: all names, IDs and records below are fictional. ----

export const seedUsers = (): User[] => [
  { id: 'u1', name: 'Dr. Meena Krishnan', email: 'meena.k@campusflow.demo', role: 'super_admin', department: 'Administration', active: true, phone: '9800000001' },
  { id: 'u2', name: 'Rajesh Kumar', email: 'rajesh.k@campusflow.demo', role: 'campus_admin', department: 'Administration', active: true, phone: '9800000002' },
  { id: 'u3', name: 'Dr. S. Anand', email: 'anand.s@campusflow.demo', role: 'hod', department: 'Computer Science', active: true, phone: '9800000003' },
  { id: 'u4', name: 'Prof. Priya Nair', email: 'priya.n@campusflow.demo', role: 'faculty', department: 'Computer Science', active: true, phone: '9800000004' },
  { id: 'u5', name: 'Arjun Menon', email: 'arjun.m@campusflow.demo', role: 'student', department: 'Computer Science', studentId: '21CS014', active: true, phone: '9800000005' },
  { id: 'u6', name: 'Karthik Raj', email: 'karthik.r@campusflow.demo', role: 'security', department: 'Security', active: true, phone: '9800000006' },
  { id: 'u7', name: 'Murugan S', email: 'murugan.s@campusflow.demo', role: 'maintenance', department: 'Maintenance', active: true, phone: '9800000007' },
  { id: 'u8', name: 'Prof. Lakshmi Devi', email: 'lakshmi.d@campusflow.demo', role: 'event_coordinator', department: 'Information Technology', active: true, phone: '9800000008' },
  { id: 'u9', name: 'Divya Ramesh', email: 'divya.r@campusflow.demo', role: 'student', department: 'Electronics', studentId: '21EC022', active: true },
  { id: 'u10', name: 'Naveen Prakash', email: 'naveen.p@campusflow.demo', role: 'student', department: 'Mechanical', studentId: '21ME031', active: true },
  { id: 'u11', name: 'Sneha Kumar', email: 'sneha.k@campusflow.demo', role: 'student', department: 'Information Technology', studentId: '21IT009', active: true },
  { id: 'u12', name: 'Rohit Varma', email: 'rohit.v@campusflow.demo', role: 'student', department: 'Computer Science', studentId: '21CS027', active: true },
  { id: 'u13', name: 'Prof. Ramesh Babu', email: 'ramesh.b@campusflow.demo', role: 'faculty', department: 'Electronics', active: true },
  { id: 'u14', name: 'Dr. Kavitha Rao', email: 'kavitha.r@campusflow.demo', role: 'hod', department: 'Electronics', active: true },
  { id: 'u15', name: 'Ananya Suresh', email: 'ananya.s@campusflow.demo', role: 'student', department: 'Civil', studentId: '21CE005', active: true },
];

const lc = (
  n: number, studentName: string, studentId: string, department: string,
  off: number, arrivalTime: string, idReturned: boolean,
): Latecomer => ({
  id: `l${n}`, studentName, studentId, department, date: offsetDate(off), arrivalTime,
  reason: 'Transport delay', idCollected: true, idReturned, recordedBy: 'Rajesh Kumar',
});

export const seedLatecomers = (): Latecomer[] => [
  lc(1, 'Arjun Menon', '21CS014', 'Computer Science', 0, '09:22', false),
  lc(2, 'Rohit Varma', '21CS027', 'Computer Science', 0, '09:41', false),
  lc(3, 'Divya Ramesh', '21EC022', 'Electronics', 0, '09:15', true),
  lc(4, 'Arjun Menon', '21CS014', 'Computer Science', -1, '09:30', true),
  lc(5, 'Rohit Varma', '21CS027', 'Computer Science', -1, '09:12', true),
  lc(6, 'Naveen Prakash', '21ME031', 'Mechanical', -2, '09:50', true),
  lc(7, 'Sneha Kumar', '21IT009', 'Information Technology', -2, '09:18', true),
  lc(8, 'Rohit Varma', '21CS027', 'Computer Science', -3, '09:35', true),
  lc(9, 'Arjun Menon', '21CS014', 'Computer Science', -4, '09:27', true),
  lc(10, 'Ananya Suresh', '21CE005', 'Civil', -4, '09:44', true),
  lc(11, 'Rohit Varma', '21CS027', 'Computer Science', -5, '09:20', true),
  lc(12, 'Naveen Prakash', '21ME031', 'Mechanical', -6, '09:33', true),
];

const room = (
  n: number, roomNumber: string, name: string, type: Classroom['type'], floor: string,
  capacity: number, facilities: string[], status: Classroom['status'],
): Classroom => ({ id: `c${n}`, roomNumber, name, type, floor, capacity, facilities, status });

export const seedClassrooms = (): Classroom[] => [
  room(1, 'G-101', 'Lecture Hall 1', 'Classroom', 'Ground Floor', 90, ['Smart Board', 'Projector', 'Wi-Fi', 'Audio System'], 'available'),
  room(2, 'G-102', 'Lecture Hall 2', 'Classroom', 'Ground Floor', 60, ['Projector', 'Wi-Fi', 'Whiteboard'], 'occupied'),
  room(3, 'F-201', 'Classroom 201', 'Classroom', 'First Floor', 60, ['Smart Board', 'Wi-Fi'], 'available'),
  room(4, 'F-202', 'Classroom 202', 'Classroom', 'First Floor', 60, ['Projector', 'Whiteboard'], 'available'),
  room(5, 'F-210', 'Computer Lab 1', 'Laboratory', 'First Floor', 40, ['Computers', 'Projector', 'Wi-Fi', 'Air Conditioning'], 'occupied'),
  room(6, 'F-211', 'Computer Lab 2', 'Laboratory', 'First Floor', 40, ['Computers', 'Wi-Fi', 'Air Conditioning'], 'available'),
  room(7, 'S-301', 'Electronics Lab', 'Laboratory', 'Second Floor', 30, ['Lab Equipment', 'Wi-Fi'], 'available'),
  room(8, 'S-302', 'Physics Lab', 'Laboratory', 'Second Floor', 30, ['Lab Equipment', 'Whiteboard'], 'maintenance'),
  room(9, 'S-305', 'Classroom 305', 'Classroom', 'Second Floor', 70, ['Smart Board', 'Projector', 'Wi-Fi'], 'available'),
  room(10, 'T-401', 'Seminar Room', 'Classroom', 'Third Floor', 50, ['Projector', 'Wi-Fi', 'Audio System'], 'available'),
];

const hb = (
  n: number, hallId: string, hallName: string, off: number, startTime: string, endTime: string,
  purpose: string, by: User, status: HallBooking['status'],
): HallBooking => ({
  id: `hb${n}`, hallId, hallName, date: offsetDate(off), startTime, endTime, purpose,
  requestedBy: by.id, requestedByName: by.name, department: by.department, status,
  createdAt: isoNow(),
});

export const seedHallBookings = (): HallBooking[] => {
  const u = seedUsers();
  return [
    hb(1, 'h1', 'Main Auditorium', 10, '09:00', '16:00', 'TechFest 2026 inauguration', u[7], 'approved'),
    hb(2, 'h2', 'Seminar Hall A', 2, '10:00', '12:00', 'Guest lecture on cloud computing', u[3], 'approved'),
    hb(3, 'h2', 'Seminar Hall A', 3, '14:00', '16:00', 'Department review meeting', u[12], 'pending'),
    hb(4, 'h3', 'Seminar Hall B', 5, '11:00', '13:00', 'Workshop on embedded systems', u[12], 'pending'),
    hb(5, 'h4', 'Conference Room', 1, '15:00', '16:00', 'Board meeting preparation', u[2], 'approved'),
    hb(6, 'h3', 'Seminar Hall B', -3, '10:00', '11:00', 'Alumni interaction', u[3], 'rejected'),
  ];
};

export const seedGatePasses = (): GatePass[] => [
  { id: 'gp1', studentId: 'u5', studentName: 'Arjun Menon', rollNo: '21CS014', department: 'Computer Science', reason: 'Medical appointment', expectedExit: `${offsetDate(0)}T14:00`, expectedReturn: `${offsetDate(0)}T17:00`, status: 'approved', qrCode: 'CF-GP-0001', createdAt: isoNow() },
  { id: 'gp2', studentId: 'u9', studentName: 'Divya Ramesh', rollNo: '21EC022', department: 'Electronics', reason: 'Family function', expectedExit: `${offsetDate(0)}T12:00`, expectedReturn: `${offsetDate(0)}T18:00`, status: 'exited', qrCode: 'CF-GP-0002', actualExit: isoNow(), createdAt: isoNow() },
  { id: 'gp3', studentId: 'u10', studentName: 'Naveen Prakash', rollNo: '21ME031', department: 'Mechanical', reason: 'Bank work', expectedExit: `${offsetDate(1)}T11:00`, expectedReturn: `${offsetDate(1)}T14:00`, status: 'pending', qrCode: 'CF-GP-0003', createdAt: isoNow() },
  { id: 'gp4', studentId: 'u12', studentName: 'Rohit Varma', rollNo: '21CS027', department: 'Computer Science', reason: 'Passport office visit', expectedExit: `${offsetDate(-1)}T10:00`, expectedReturn: `${offsetDate(-1)}T15:00`, status: 'returned', qrCode: 'CF-GP-0004', actualExit: isoNow(), actualReturn: isoNow(), createdAt: isoNow() },
  { id: 'gp5', studentId: 'u11', studentName: 'Sneha Kumar', rollNo: '21IT009', department: 'Information Technology', reason: 'Personal errand', expectedExit: `${offsetDate(0)}T15:00`, expectedReturn: `${offsetDate(0)}T17:00`, status: 'verified', qrCode: 'CF-GP-0005', createdAt: isoNow() },
];

export const seedOnDuty = (): OnDuty[] => [
  { id: 'od1', studentId: 'u5', studentName: 'Arjun Menon', department: 'Computer Science', purpose: 'Inter-college hackathon', date: offsetDate(7), status: 'approved' },
  { id: 'od2', studentId: 'u5', studentName: 'Arjun Menon', department: 'Computer Science', purpose: 'Technical symposium volunteer', date: offsetDate(12), status: 'pending' },
  { id: 'od3', studentId: 'u9', studentName: 'Divya Ramesh', department: 'Electronics', purpose: 'Paper presentation', date: offsetDate(5), status: 'pending' },
];

export const seedEvents = (): CampusEvent[] => [
  { id: 'e1', title: 'TechFest 2026', description: 'Annual technical festival with coding contests and project expo.', category: 'Technical', date: offsetDate(10), startTime: '09:30', venue: 'Main Auditorium', organizerId: 'u8', organizerName: 'Prof. Lakshmi Devi', department: 'Information Technology', capacity: 400, teamEvent: true, status: 'approved', createdAt: isoNow() },
  { id: 'e2', title: 'Cloud Computing Workshop', description: 'Hands-on workshop on cloud fundamentals.', category: 'Workshop', date: offsetDate(4), startTime: '10:00', venue: 'Seminar Hall A', organizerId: 'u4', organizerName: 'Prof. Priya Nair', department: 'Computer Science', capacity: 100, teamEvent: false, status: 'approved', createdAt: isoNow() },
  { id: 'e3', title: 'Inter-Department Cricket', description: 'Knockout cricket tournament.', category: 'Sports', date: offsetDate(15), startTime: '08:00', venue: 'Main Ground', organizerId: 'u8', organizerName: 'Prof. Lakshmi Devi', department: 'Information Technology', capacity: 200, teamEvent: true, status: 'pending', createdAt: isoNow() },
  { id: 'e4', title: 'Cultural Night', description: 'Music and dance performances.', category: 'Cultural', date: offsetDate(-8), startTime: '17:00', venue: 'Main Auditorium', organizerId: 'u8', organizerName: 'Prof. Lakshmi Devi', department: 'Information Technology', capacity: 450, teamEvent: false, status: 'completed', createdAt: isoNow() },
  { id: 'e5', title: 'Robotics Seminar', description: 'Talk on industrial robotics.', category: 'Seminar', date: offsetDate(20), startTime: '14:00', venue: 'Seminar Hall B', organizerId: 'u13', organizerName: 'Prof. Ramesh Babu', department: 'Electronics', capacity: 80, teamEvent: false, status: 'pending', createdAt: isoNow() },
];

export const seedRegistrations = (): EventRegistration[] => [
  { id: 'r1', eventId: 'e1', userId: 'u5', name: 'Arjun Menon', teamName: 'Byte Force', attended: false, certificateIssued: false },
  { id: 'r2', eventId: 'e1', userId: 'u12', name: 'Rohit Varma', teamName: 'Byte Force', attended: false, certificateIssued: false },
  { id: 'r3', eventId: 'e2', userId: 'u5', name: 'Arjun Menon', attended: false, certificateIssued: false },
  { id: 'r4', eventId: 'e2', userId: 'u11', name: 'Sneha Kumar', attended: false, certificateIssued: false },
  { id: 'r5', eventId: 'e4', userId: 'u9', name: 'Divya Ramesh', attended: true, feedbackRating: 5, certificateIssued: true },
  { id: 'r6', eventId: 'e4', userId: 'u5', name: 'Arjun Menon', attended: true, feedbackRating: 4, certificateIssued: true },
];

export const seedComplaints = (): Complaint[] => [
  { id: 'cm1', title: 'Projector not working in F-202', description: 'Projector does not power on.', category: 'Electrical', department: 'Computer Science', priority: 'high', status: 'assigned', raisedBy: 'u4', raisedByName: 'Prof. Priya Nair', assignedTo: 'u7', assignedToName: 'Murugan S', createdAt: isoNow() },
  { id: 'cm2', title: 'Water leakage in washroom', description: 'Tap leaking continuously on the first floor.', category: 'Plumbing', department: 'Electronics', priority: 'medium', status: 'in_progress', raisedBy: 'u13', raisedByName: 'Prof. Ramesh Babu', assignedTo: 'u7', assignedToName: 'Murugan S', createdAt: isoNow() },
  { id: 'cm3', title: 'Broken benches in G-102', description: 'Three benches need repair.', category: 'Furniture', department: 'Computer Science', priority: 'low', status: 'open', raisedBy: 'u4', raisedByName: 'Prof. Priya Nair', createdAt: isoNow() },
  { id: 'cm4', title: 'Wi-Fi down in Computer Lab 2', description: 'No network in the lab since morning.', category: 'Network and Internet', department: 'Information Technology', priority: 'critical', status: 'assigned', raisedBy: 'u4', raisedByName: 'Prof. Priya Nair', assignedTo: 'u7', assignedToName: 'Murugan S', createdAt: isoNow() },
  { id: 'cm5', title: 'Light fittings flickering', description: 'Corridor lights flicker on the second floor.', category: 'Electrical', department: 'Mechanical', priority: 'medium', status: 'resolved', raisedBy: 'u13', raisedByName: 'Prof. Ramesh Babu', assignedTo: 'u7', assignedToName: 'Murugan S', resolution: 'Replaced faulty starter units.', createdAt: isoNow() },
  { id: 'cm6', title: 'Dustbins overflowing near canteen', description: 'Cleaning required.', category: 'Cleaning and Maintenance', department: 'Civil', priority: 'low', status: 'closed', raisedBy: 'u4', raisedByName: 'Prof. Priya Nair', assignedTo: 'u7', assignedToName: 'Murugan S', resolution: 'Cleaned and schedule updated.', createdAt: isoNow() },
];

export const seedGateLogs = (): GateLog[] => [
  { id: 'gl1', passId: 'gp2', code: 'CF-GP-0002', studentName: 'Divya Ramesh', rollNo: '21EC022', action: 'verify', result: 'valid', note: 'Pass is approved and within its time window.', recordedBy: 'Karthik Raj', createdAt: isoNow() },
  { id: 'gl2', passId: 'gp2', code: 'CF-GP-0002', studentName: 'Divya Ramesh', rollNo: '21EC022', action: 'exit', result: 'valid', note: 'Exit recorded.', recordedBy: 'Karthik Raj', createdAt: isoNow() },
  { id: 'gl3', passId: 'gp4', code: 'CF-GP-0004', studentName: 'Rohit Varma', rollNo: '21CS027', action: 'exit', result: 'valid', note: 'Exit recorded.', recordedBy: 'Karthik Raj', createdAt: isoNow() },
  { id: 'gl4', passId: 'gp4', code: 'CF-GP-0004', studentName: 'Rohit Varma', rollNo: '21CS027', action: 'return', result: 'valid', note: 'Return recorded.', recordedBy: 'Karthik Raj', createdAt: isoNow() },
];

export const seedNotifications = (): AppNotification[] => [
  { id: 'n1', userId: 'u5', title: 'Gate pass approved', message: 'Your gate pass for today 14:00 was approved.', createdAt: isoNow(), read: false },
  { id: 'n2', userId: 'u5', title: 'Event registration confirmed', message: 'You are registered for TechFest 2026.', createdAt: isoNow(), read: false },
  { id: 'n3', userId: 'u4', title: 'Hall booking approved', message: 'Seminar Hall A is confirmed for your guest lecture.', createdAt: isoNow(), read: false },
  { id: 'n4', role: 'campus_admin', title: 'New hall booking request', message: 'Prof. Ramesh Babu requested Seminar Hall A.', createdAt: isoNow(), read: false },
  { id: 'n5', userId: 'u7', title: 'New complaint assigned', message: 'Wi-Fi down in Computer Lab 2 (critical).', createdAt: isoNow(), read: false },
  { id: 'n6', userId: 'u8', title: 'Event pending approval', message: 'Inter-Department Cricket is awaiting approval.', createdAt: isoNow(), read: false },
];
