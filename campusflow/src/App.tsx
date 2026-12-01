import type { ReactElement } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import AppLayout from './layouts/AppLayout';
import { RequireAuth, RoleGuard } from './routes/guards';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/dashboard/DashboardPage';
import LatecomersPage from './pages/LatecomersPage';
import ClassroomsPage from './pages/ClassroomsPage';
import HallBookingPage from './pages/HallBookingPage';
import UsersPage from './pages/UsersPage';
import ReportsPage from './pages/ReportsPage';
import NotificationsPage from './pages/NotificationsPage';
import SettingsPage from './pages/SettingsPage';
import ProfilePage from './pages/ProfilePage';
import GatePassPage from './pages/GatePassPage';
import EventsPage from './pages/EventsPage';
import EventDetailPage from './pages/EventDetailPage';
import ComplaintsPage from './pages/ComplaintsPage';
import ComplaintDetailPage from './pages/ComplaintDetailPage';

const guard = (path: string, el: ReactElement) => <RoleGuard path={path}>{el}</RoleGuard>;

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route element={<RequireAuth><AppLayout /></RequireAuth>}>
        <Route index element={<DashboardPage />} />
        <Route path="latecomers" element={guard('/latecomers', <LatecomersPage />)} />
        <Route path="classrooms" element={guard('/classrooms', <ClassroomsPage />)} />
        <Route path="halls" element={guard('/halls', <HallBookingPage />)} />
        <Route path="gate-passes" element={guard('/gate-passes', <GatePassPage />)} />
        <Route path="events" element={guard('/events', <EventsPage />)} />
        <Route path="events/:id" element={guard('/events', <EventDetailPage />)} />
        <Route path="complaints" element={guard('/complaints', <ComplaintsPage />)} />
        <Route path="complaints/:id" element={guard('/complaints', <ComplaintDetailPage />)} />
        <Route path="users" element={guard('/users', <UsersPage />)} />
        <Route path="reports" element={guard('/reports', <ReportsPage />)} />
        <Route path="notifications" element={guard('/notifications', <NotificationsPage />)} />
        <Route path="settings" element={guard('/settings', <SettingsPage />)} />
        <Route path="profile" element={guard('/profile', <ProfilePage />)} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
