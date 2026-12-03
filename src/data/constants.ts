import type { Hall } from '../types';

export const DEPARTMENTS = [
  'Computer Science',
  'Electronics',
  'Mechanical',
  'Civil',
  'Information Technology',
];

export const FACILITIES = [
  'Smart Board',
  'Projector',
  'Wi-Fi',
  'Air Conditioning',
  'Computers',
  'Lab Equipment',
  'Whiteboard',
  'Audio System',
];

export const FLOORS = ['Ground Floor', 'First Floor', 'Second Floor', 'Third Floor'];

export const HALLS: Hall[] = [
  { id: 'h1', name: 'Main Auditorium', capacity: 500 },
  { id: 'h2', name: 'Seminar Hall A', capacity: 120 },
  { id: 'h3', name: 'Seminar Hall B', capacity: 80 },
  { id: 'h4', name: 'Conference Room', capacity: 30 },
];

export const EVENT_CATEGORIES = ['Technical', 'Cultural', 'Sports', 'Workshop', 'Seminar'];
export const COMPLAINT_CATEGORIES = [
  'Electrical',
  'Plumbing',
  'Furniture',
  'Classroom Equipment',
  'Laboratory Equipment',
  'Network and Internet',
  'Cleaning and Maintenance',
  'Other',
];
