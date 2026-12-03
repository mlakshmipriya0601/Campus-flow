import {
  BarChart3, Bell, Building2, CalendarDays, Clock, DoorOpen, LayoutDashboard, MessageSquareWarning,
  School, Settings as SettingsIcon, UserCircle, Users, type LucideIcon,
} from 'lucide-react';
import type { Role } from '../types';

export interface NavItem {
  label: string;
  path: string;
  icon: LucideIcon;
  roles: Role[];
}

const ALL: Role[] = ['super_admin', 'campus_admin', 'hod', 'faculty', 'student', 'security', 'maintenance', 'event_coordinator'];

/** Single source of truth for sidebar visibility AND route protection. */
export const NAV: NavItem[] = [
  { label: 'Dashboard', path: '/', icon: LayoutDashboard, roles: ALL },
  { label: 'Latecomer Management', path: '/latecomers', icon: Clock, roles: ['super_admin', 'campus_admin', 'hod'] },
  { label: 'Classroom Information', path: '/classrooms', icon: School, roles: ['super_admin', 'campus_admin', 'hod', 'faculty', 'event_coordinator'] },
  { label: 'Hall Booking', path: '/halls', icon: Building2, roles: ['super_admin', 'campus_admin', 'hod', 'faculty', 'event_coordinator'] },
  { label: 'Gate Pass Management', path: '/gate-passes', icon: DoorOpen, roles: ['super_admin', 'campus_admin', 'hod', 'faculty', 'student', 'security'] },
  { label: 'College Events', path: '/events', icon: CalendarDays, roles: ['super_admin', 'campus_admin', 'hod', 'faculty', 'student', 'event_coordinator'] },
  { label: 'Complaint Management', path: '/complaints', icon: MessageSquareWarning, roles: ['super_admin', 'campus_admin', 'hod', 'faculty', 'maintenance'] },
  { label: 'User Management', path: '/users', icon: Users, roles: ['super_admin'] },
  { label: 'Reports', path: '/reports', icon: BarChart3, roles: ['super_admin', 'campus_admin', 'hod'] },
  { label: 'Notifications', path: '/notifications', icon: Bell, roles: ALL },
  { label: 'Settings', path: '/settings', icon: SettingsIcon, roles: ['super_admin'] },
  { label: 'Profile', path: '/profile', icon: UserCircle, roles: ALL },
];

export const navFor = (role: Role) => NAV.filter((n) => n.roles.includes(role));
export const canAccess = (role: Role, path: string) => !!NAV.find((n) => n.path === path)?.roles.includes(role);
