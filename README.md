# CampusFlow – Single Campus Operations Management

CampusFlow is a comprehensive, role-based campus operations platform designed to digitize and streamline day-to-day administrative and student workflows. Built to replace fragmented manual logs and paper approvals, it unifies Gate Pass Verification, Hall Bookings, College Event Management, Facility Complaints, Latecomer Tracking, and Classroom Allocations into a single cohesive web application across eight distinct campus roles.

🏗️ System Architecture Overview

Frontend (Current Baseline v1): A single-page application built with React, TypeScript (Strict Mode), Tailwind CSS, and Vite (~6,500 lines of code across 73 files). It features a clean, Promise-based service layer (src/services/) currently backed by browser localStorage and reactive custom events (cf:change) to simulate real-time multi-tab updates.

Target Backend (Next Stage): A modular monolith built with FastAPI (Python), SQLAlchemy 2.x, Pydantic v2, and PostgreSQL (with btree_gist exclusion constraints and Alembic migrations), designed to enforce server-side authentication, role-based access control (RBAC), and transactional integrity.

✅ What Has Been Implemented (Frontend & Demo Baseline v1)

The entire user interface, navigation structure, role-based routing, and client-side business logic have been built and verified:

1. Core Foundation & Role-Based Access UI

Eight Campus Roles: Tailored views and route guards driven by a single source of truth (src/routes/navigation.ts) for Super Admin, Campus Administrator, Head of Department (HOD), Faculty/Staff, Student, Security, Maintenance Staff, and Event Coordinator.

Action-Level Permission Helpers: Granular UI permission checks (src/utils/permissions.ts) covering 15 distinct actions (e.g., gatepass.verify, event.approve, complaint.work) and department-level visibility scoping.

API-Ready Service Layer: All data operations return Promises and map directly to planned REST API endpoints, ensuring a clean seam for backend integration.

XSS-Safe UI: Strict TypeScript enforcement with zero raw HTML injection (dangerouslySetInnerHTML or eval).

2. Completed Functional Modules

Gate Pass Management (services/gatePass.ts): End-to-end student pass requests, HOD/Faculty verification and approval, QR code generation, Security verification/exit/return logging, and a client-side Geo-Fence check panel.

College Event Management (services/events.ts): Event proposals with automatic hall booking upon admin approval, individual and team registrations (2–5 members), event schedule builders, attendance tracking (via code or checklist), post-event feedback ratings, and digital certificate generation.

Complaint Management (services/complaints.ts): Faculty issue reporting with up to 3 image attachments, HOD/Admin review and priority triage, assignment to Maintenance Staff, progress notes, resolution submission, and closure/reopening history.

Hall Booking (pages/HallBookingPage.tsx): Real-time slot availability checks, booking requests, conflict detection against approved events/bookings, and administrative approval, rejection, or cancellation workflows.

Latecomer Management (pages/LatecomersPage.tsx): Recording late student arrivals, tracking physical ID card collection and return status, and filtering by date and department.

Classroom Information (pages/ClassroomsPage.tsx): Centralized room directory tracking room numbers, floors, seating capacities, room types, available facilities, and operational status.

Supporting Dashboards & Utilities: Role-specific dashboard summary cards, in-app notification center, user directory and role management (with last-active Super Admin safeguards), user profile editing, system settings, and CSV-exportable operational reports.

🚧 What Is Yet to Be Implemented (Backend, Security & End-to-End Integration)

While the frontend is feature-complete as a single-browser prototype, all data currently resides in localStorage and permissions are enforced only in the browser. To make CampusFlow secure and production-ready for real campus deployment, the following work remains:

Phase 1: Backend Infrastructure & PostgreSQL Database

[ ] FastAPI Application Setup: Initialize the modular backend (routers/, services/, models/, schemas/, policies/) with Uvicorn, SQLAlchemy 2.x, and Alembic database migrations.

[ ] Normalized Relational Schema: Create PostgreSQL tables for departments, users, refresh tokens, campus settings, classrooms, halls, hall bookings, gate passes, gate logs, events, registrations, complaints, history logs, and notifications.

[ ] Database-Level Concurrency & Constraints: Implement PostgreSQL btree_gist exclusion constraints (no_hall_overlap and no_student_pass_overlap) and row-level locking (SELECT ... FOR UPDATE) to prevent double-booked halls, overlapping gate passes, or event over-registration under concurrent traffic.

[ ] Demo Data Migration Script: Build scripts/import_demo_data.py to seed initial departments, halls, categories, and user accounts with one-time initial passwords.

Phase 2: Real Authentication & Server-Side Authorization

[ ] Secure Authentication Flow: Replace simulated localStorage user selection with POST /api/auth/login, argon2-cffi password hashing, short-lived JWT access tokens (15 mins), and HttpOnly refresh token cookies (7 days).

[ ] Server-Side RBAC & Scoping: Enforce the 15 action permissions and department/ownership filters via FastAPI dependencies (require_action) so the server never trusts identity or role claims from the client.

[ ] Cryptographic QR Tokens: Upgrade gate pass QR payloads from predictable sequential IDs (CF-GP-0001) to cryptographically random, unguessable qr_token strings.

[ ] CSV Formula Injection Sanitization: Neutralize exported CSV cells starting with =, +, -, or @ to prevent spreadsheet macro/formula execution.

Phase 3: Backend Business Logic & Bug Fixes

[ ] Port Page-Level Rules to Services: Move validation and state transitions currently embedded in React pages (Hall Booking approvals, Latecomer logging, User management) into transactional backend services.

[ ] Fix Gate Pass Time Window Validation: Enforce both expected_exit and expected_return boundaries during security gate verification (currently only expected_return is checked).

[ ] Per-User Notification Records: Generate individual notification rows per recipient so marking read or deleting a notification only affects that specific user rather than everyone in a role.

[ ] Sync Event & Hall Cancellations: Automatically update or flag the linked event if an administrator cancels its associated hall booking.

[ ] Normalize User Names via Foreign Keys: Look up user names dynamically via foreign keys instead of copying static strings, ensuring profile name changes propagate everywhere.

[ ] File-Based Photo Storage: Store complaint photos on disk or object storage rather than base64 strings in JSON, served securely via GET /api/complaints/{id}/photos/{photoId}.

[ ] Complete On-Duty Request Workflow: Build the missing frontend submission form and backend endpoint for student On-Duty requests (currently represented only by seed data).

Phase 4: Frontend-to-Backend Integration & Production Hardening

[ ] Connect Frontend Services to REST API: Replace localStorage reads/writes in src/services/* with fetch/HTTP calls carrying Authorization: Bearer <token> headers and automatic token refresh.

[ ] Network Error Handling & Error Boundaries: Add React Error Boundaries, loading spinners, and structured error toast handling (401, 403, 404, 409, 422) across all data hooks and forms.

[ ] Timezone Standardization: Store all timestamps in UTC (timestamptz) on the server and format them cleanly for the local campus timezone on the client.

[ ] Repository & Testing Hygiene: Add .gitignore, package-lock.json, .env.example, ESLint rules, and an automated pytest + httpx test suite covering permissions, conflicts, and workflows.

🎯 Conclusion & Summary

CampusFlow has successfully completed its Frontend & UX Architecture phase, delivering a well-structured, modular React + TypeScript application that accurately models real-world college workflows across eight user roles. Because the frontend was intentionally built with strict typing and an isolated, Promise-based service layer, it provides a clean foundation for backend integration without requiring UI rewrites.

Completing the remaining FastAPI + PostgreSQL backend phases will transform CampusFlow from an interactive single-browser prototype into a secure, concurrent, multi-user enterprise platform—ensuring true authentication, tamper-proof role enforcement, atomic database transactions, and reliable daily operations across the entire campus.
