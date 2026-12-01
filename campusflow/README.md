# CampusFlow – Single Campus Operations Management

A React + TypeScript web application for managing day-to-day operations of one college campus.
This is a **frontend-only demo**: all data is fictional and stored in your browser's `localStorage`.
There is **no backend and no database yet**.

## Status

| Stage | Scope | Status |
|-------|-------|--------|
| 1 | Setup, theme, layout, demo login, role-based navigation, 8 role dashboards | Written |
| 2 | Latecomer Management, Classroom Information, Hall Booking (+ Users, Reports, Notifications, Settings, Profile) | Written |
| 3A | Gate Pass Management (requests, approval, QR, security verification, exit/return, geo-fencing demo panel, notifications, reports) | Written |
| 3B | College Event Management (events, approval, registration, teams, schedule, hall-booking integration, QR attendance demo, feedback, certificates, reports) | Written |
| 3C | Complaint Management (registration with photos, categories, priorities, assignment, status workflow with history, notifications, reports) | Written |
| 4 | Integration and consistency check across the six modules | Done (static + service-level checks only) |
| 5 | Baseline v1 preparation (final review, README, ZIP) | Done. Full build, browser testing and responsive polish are still **not done** |

> **Verification status:** the code has NOT been compiled, built or run in a browser. Package installation was
> blocked in the environment where it was written (no network). Checks actually done: a syntax-level TypeScript
> pass (0 syntax errors), a script confirming every relative import resolves and every named import is exported
> (73 files, 0 problems at the last check, plus a runtime test of the complaint permission rules for all eight roles), and an unused-import scan. A full type-check was not possible without `@types/react`;
> the type errors that remain in that partial check are only `key`-prop complaints caused by the missing types.
> There is no `package-lock.json` for the same reason; `npm install` will create one.
> Run `npm run build` first and fix anything the compiler reports.

## Technologies

React 18, TypeScript, Vite, Tailwind CSS (Inter font), React Router, Recharts, Lucide React, qrcode.react (QR codes for gate passes).

## Installation and running

Requires Node.js 18 or newer.

```bash
npm install
npm run dev      # start the dev server (usually http://localhost:5173)
npm run build    # type-check and create a production build
```

## Demo roles

No passwords. Pick a role on the sign-in page; switch roles any time from the profile menu (top right).

| Role | Demo user | What to try |
|------|-----------|-------------|
| Super Admin | Dr. Meena Krishnan | Users, Settings, Reports, all gate passes and history |
| Campus Administrator | Rajesh Kumar | Latecomers, classrooms, hall approvals, gate pass approvals, review/assign/close complaints |
| HOD | Dr. S. Anand (Computer Science) | Department latecomers/reports, department gate pass approvals, review/assign department complaints |
| Faculty / Staff | Prof. Priya Nair (Computer Science) | Hall requests, department gate pass approvals, create/manage own events, register complaints with photos |
| Student | Arjun Menon | Request/cancel gate passes, register for events (individual or team), attendance QR, feedback, certificates |
| Security Personnel | Karthik Raj | QR verification, record exit/return, history |
| Maintenance Staff | Murugan S | See assigned complaints, start work, progress updates, submit resolution |
| Event Coordinator | Prof. Lakshmi Devi | Create events, manage participants, QR attendance, complete events, issue certificates |

Settings → **Reset demo data** (Super Admin) restores the original data.

## Implemented features

**Latecomer Management** – record/edit/delete arrivals, ID card collect/return, repeat-latecomer list, daily and department charts, search/filters, CSV export. HOD sees only their department.

**Classroom Information** – add/edit/view/delete rooms and labs, capacity, floor, facilities, availability status, search and filters.

**Hall Booking** – request with live availability check, overlap prevention for approved bookings (re-checked at approval), approve/reject (reason)/cancel, notifications.

**Gate Pass Management (Stage 3A)**
- Students: request a pass (reason, exit and return date/time, validated), see own passes and statuses, cancel pending/verified requests, view the QR code of approved passes. Overlapping active passes are blocked.
- Staff approval: Campus Admin and Super Admin see all requests; HOD and Faculty see only their own department. Reviewers can mark a student as verified, approve, or reject with a required reason.
- QR: approved passes show a QR code (qrcode.react) containing only the pass ID.
- Security: verification screen where the pass code is typed or pasted. Result shown as Valid, Invalid, Expired or Used. Security can record exit and return only when allowed; duplicate exit/return, unapproved, rejected, cancelled and expired passes are refused. Every verification, exit, return and refusal is stored in the history table. Security also has a searchable list of approved/active passes (by student ID or pass ID).
- Statuses: Pending, Verified, Approved, Rejected, Cancelled, Exited, Returned, plus a displayed "Expired" for approved passes past their return time.
- Notifications (existing system): submitted, verified, approved, rejected, exit recorded, return recorded. Admins/HOD are notified of new requests.
- Reports: gate pass counts by status, exits/returns today, verification results, CSV export (department-limited for HOD).
- Geo-fencing demo panel (students and security): location is requested only when the button is pressed, read once (no continuous tracking), permission status is shown, and denied/unavailable cases show a message. No campus boundary is configured. Users may enter optional test coordinates, and the panel only compares the reading with those test values. Location is never stored or sent and does not affect approval.

**College Event Management (Stage 3B)**
- Roles: Super Admin, Event Coordinator and Faculty can create events; Faculty/organizers manage their own events, Event Coordinator and Super Admin manage all. Super Admin and Campus Administrator approve or reject (reason required). HOD and Campus Administrator can view participants read-only (HOD only for their department). Students see approved/completed events and register. Security and Maintenance have no access.
- Create/edit: title, description, category, department, date, start/end time, venue, capacity, team or individual. Only pending or rejected events can be edited; saving a rejected event resubmits it.
- Hall Booking integration: choosing a hall checks availability against confirmed bookings (and other planned events). On approval the availability is re-checked and a confirmed Hall Booking is created automatically; approval is refused if the slot was taken meanwhile. "Other venue" events are not booked through Hall Booking.
- Schedule: organizers add/remove timed sessions inside the event's time window; registered students are notified.
- Registration: individual events allow individual registration only; team events allow team registration only (team name unique per event, 2–5 students including the leader, no student registered twice, capacity enforced). Students can cancel before the event (a team leader cancels the whole team). Organizers can remove participants.
- QR attendance (demo): each registration gets a code and QR shown to the student; the organizer types/pastes the code, or marks a participant present manually. Duplicate attendance is refused. Attendance is allowed on any date for approved events so the demo can be tested; a note is shown when the event is not today.
- Completion, feedback, certificates: organizer marks an approved event completed. Attended participants can then rate (1–5) and comment once. The organizer issues certificate records for attended participants (once each); students and organizers can view an on-screen certificate.
- Notifications: submitted, approved, rejected, resubmitted, registration (student and organizer), team registration, cancellation, removal, schedule update, attendance, completion, feedback, certificate.
- Reports: event totals by status, registrations, attendance, certificates, average rating, per-event table, CSV export (also a participant list CSV on each event page).

**Complaint Management (Stage 3C)**
- Roles: Faculty / Staff register complaints and see only their own. Super Admin and Campus Administrator review all complaints; HOD reviews only their own department's. Maintenance Staff see only complaints assigned to them. Student, Security Personnel and Event Coordinator have no access (not in the navigation; direct URLs show "Access denied").
- Registration: title, detailed description, category, priority, department, location/room, up to 3 photos, with validation. The submitter can edit a complaint only while it is still "Submitted".
- Categories: Electrical, Plumbing, Furniture, Classroom Equipment, Laboratory Equipment, Network and Internet, Cleaning and Maintenance, Other. Priorities: Low, Medium, High, Critical (reviewers can change priority; submitter and assignee are notified).
- Workflow: Submitted → Under review → Assigned → In progress → Resolved (awaiting review) → Closed. A reviewer can Reject a complaint that is Submitted or Under review (reason required), and can send a Resolved complaint back to In progress (reason required). Reviewers can assign directly from Submitted and reassign while Assigned or In progress. Maintenance Staff can start work, add progress updates and submit resolution notes (at least 10 characters). Closed and Rejected are final.
- Details page: ID (e.g. CMP-1), description, category, department, location, priority, submitter, assignee, photos (click to enlarge), resolution notes, timestamps and a full status history (who, what, when). Seeded complaints get a baseline history entry.
- Notifications (existing system): submission (submitter, Campus Administrators, department HOD), review started, assignment (assignee and submitter; previous assignee on reassignment), priority change, work started, progress update, resolution submitted (submitter, Campus Administrators, HOD), closed, reopened, rejected.
- Reports: totals (pending = submitted/under review/assigned, in progress, resolved, closed, rejected), department-wise, category-wise, priority-wise counts, Maintenance Staff assignment table, and a complaint CSV export. HOD reports are limited to their department.
- Dashboards: "open complaint" counts on the Super Admin and Campus Administrator dashboards now include "Under review" and exclude "Rejected".
- Photos: stored as shrunk JPEG data URLs inside this browser's localStorage. Nothing is uploaded to any server. Allowed types JPG/PNG/WebP, max 5 MB per picked file, at most 3 photos per complaint. localStorage holds only about 5 MB per site, so many photos can fill it; saving then fails with a "Browser storage is full" message and nothing is lost. Settings → Reset demo data frees the space.

**Shared** – role-based sidebar and route guards (`routes/navigation.ts`), notifications panel, user management, reports, settings, profile.

## Project structure

```
src/
  components/   ui/ (shared UI, DataTable, Modal) + latecomers/ classrooms/ halls/ users/ gatepass/
  context/      auth and toast providers
  data/         demo seed data and constants
  hooks/        useCollection, useSettings, notifications
  layouts/      sidebar, top bar, app shell
  pages/        one file per page; dashboard/ holds the eight role dashboards
  routes/       navigation + role guards (single source of truth for access)
  services/     data access layer (localStorage today, REST later); gatePass.ts holds gate pass rules
  types/        TypeScript interfaces
  utils/        dates, CSV, permissions, booking overlap, gate pass evaluation, geo distance
```

## Known limitations

- Never compiled or run (see Status). Expect some first-build fixes.
- No real authentication or security. Role switching is for testing only.
- Gate pass QR is a demo: it only holds the pass ID and is checked against this browser's data. It is **not** secure verification. Camera scanning is not implemented; the code is typed or pasted.
- Geo-fencing is a demo panel only: no real campus boundary, no background tracking, no automatic enforcement. Real geo-fencing needs backend/device integration.
- Data is stored per browser; it is not shared between users or devices.
- Notifications are in-app only (no email/SMS/push).
- Student verification is a manual "Verify" click by staff; there is no student-record lookup.
- Hall booking overlap checks and gate pass rules run in the browser only.
- On-duty requests appear on the student dashboard (demo data) but have no request form yet.
- Complaints: only Faculty / Staff can register complaints (as specified); there is no "Rejected → resubmit" step, the submitter must register a new complaint.
- Complaints: the complaint department field is chosen by the submitter. HOD review rights depend on it matching the HOD's department.
- Complaints: assignment is limited to Maintenance Staff users that exist in User Management (the demo has one: Murugan S).
- Complaints: no real file upload, no photo storage outside the browser, no email/SMS. Seeded complaints have no location or photos.
- Complaints: the service logic and permission rules have been run in Node (Stage 4 test). The pages have not been run in a browser.
- The student dashboard's "My on-duty requests" tile is a count only (demo data); it no longer links anywhere because there is no on-duty form.
- Events: certificates are on-screen records only (no PDF, signature or verification); camera QR scanning is not available; team members are added directly without an invitation/accept step.
- Events: approved events cannot be edited (to avoid desynchronising the Hall Booking). If the linked booking is cancelled in Hall Booking, the event is not updated.
- Events: the seeded demo events were created before the hall integration, so they have no end time or linked hall booking.
- Events: HOD can view but not approve events; approval is limited to Super Admin and Campus Administrator.
- Events: students must be members of the demo user list to be chosen as team members.
- Event reports include events visible to the role; the HOD report is limited to their department.

## Stage 4 – Integration and consistency check

Checked (no redesign, no new features): routes ↔ sidebar ↔ role guards, the permission matrix for all eight roles, dashboard counts, hall booking ↔ event approval, gate pass approval/security flow, complaint workflow, notifications, report totals, department restrictions, status vocabularies and localStorage keys.

Fixed:
1. **Reset demo data** left `campusflow:geofence` behind; it now clears every `campusflow:` key.
2. **Event Coordinator dashboard** counted only events the coordinator created, while the Events page shows all events to coordinators; it now counts all events.
3. **Maintenance dashboard** showed complaint statuses with the generic badge; it now uses the complaint status badge.
4. **Student dashboard** "My on-duty requests" tile linked to Gate Pass (no on-duty form); the link was removed.
(Earlier in Stage 4: Super Admin open-complaints count excludes rejected; Campus Admin count includes "under review".)

How it was checked (no `npm install`, no build, no browser): TypeScript syntax check of all files, an import/export resolution script (73 files, 0 problems), and a Node script that ran the real service layer (compiled to CommonJS with a localStorage shim) through gate pass, event ↔ hall booking, complaint, notification, report and permission scenarios (278 of 278 checks passed after the fixes; the earlier run had 277 of 278, the failure being the reset-demo-data issue fixed in item 1).

Not verified: `npm run build`, rendering of any page, click-through behaviour, responsive layout, camera/geolocation, real browser localStorage limits.

Remaining limitations: role-wide notifications (e.g. "campus admin") share one read flag; cancelling a linked hall booking does not update its event; on-duty requests have no form.

## Baseline v1

This is the CampusFlow Baseline v1: six modules, eight roles, demo data in browser localStorage. It is a demo baseline, **not production-ready**.

- No connected backend or database; all data lives in this browser's localStorage and the login is a demo role picker.
- Notifications are in-app only (no email/SMS). Notifications sent to a whole role share one read flag.
- On-duty requests have no form. Cancelling a linked hall booking does not update its event.
- The project has not been built (`npm run build`) or tested in a browser. Run `npm install`, then `npm run build`, and expect to fix a few first-build issues.
- CSV exports are quoted but not sanitised against spreadsheet formula characters (`=`, `+`, `-`, `@`) at the start of free-text cells.

## Future Python backend plan

All data access goes through `src/services/`. Each service reads/writes `localStorage` and returns Promises, so pages need little change when a backend is added.

1. Build a Python REST API (for example FastAPI or Django REST Framework) with a database such as PostgreSQL.
2. Replace `createCollection` in `src/services/collection.ts` with `fetch` calls, and `authApi` with JWT login.
3. Gate pass rules in `src/services/gatePass.ts` map to endpoints listed in that file's header comment; the server must repeat every check.
4. Planned endpoints: `/api/auth`, `/api/users`, `/api/latecomers`, `/api/classrooms`, `/api/hall-bookings`, `/api/gate-passes`, `/api/gate-logs`, `/api/events`, `/api/complaints`, `/api/notifications`, `/api/reports`.
5. Needs backend/device support: real login, shared data, signed QR tokens, camera scanning, email/SMS, photo storage, GPS geo-fencing with an administrator-defined boundary.
