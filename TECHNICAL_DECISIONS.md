# Technical Decisions

This document explains the main technical choices made while building the Preproute Test Management application: libraries, project structure, data flow, and trade-offs. It describes only what is implemented in this codebase.

## Overview

The app is a single-page application (SPA) that lets users:

- Log in with credentials
- View, search, edit, and delete tests on a dashboard
- Create tests in two steps: metadata, then MCQ questions
- Publish immediately or schedule publishing with live-until options
- Navigate to a Test Tracking route (placeholder UI only)

The frontend talks to a REST API via Axios. `vercel.json` is included for static hosting with client-side routing support.

---

## Implemented Features

| Feature | Status |
| --- | --- |
| Login / logout | Implemented |
| Dashboard (list, search, delete, edit) | Implemented |
| Test metadata form | Implemented |
| MCQ question authoring | Implemented |
| Rich text for questions and solutions | Implemented |
| Bulk MCQ CSV import / template download | Implemented |
| Edit existing test | Implemented |
| Publish now / schedule publish | Implemented |
| Test Tracking page | Placeholder only (route + layout, no tracking logic) |

---

## Tech Stack

| Category | Choice | Rationale |
| --- | --- | --- |
| **Core** | React 19, TypeScript, Vite | Modern React with strong typing; Vite gives fast dev feedback and a simple production build. |
| **Routing** | React Router DOM | Client-side routing for login, dashboard, test creation, and test tracking routes. |
| **State** | Redux Toolkit, React Redux | Shared state across pages (auth, test list, multi-step creation drafts) with predictable updates. |
| **Forms** | React Hook Form | Handles complex forms and dynamic fields (e.g. MCQ options) with minimal re-renders. |
| **HTTP** | Axios | Interceptors for auth headers; familiar request/response API. |
| **Styling** | Tailwind CSS v4 | Utility-first CSS integrated via the Vite plugin; no separate PostCSS setup. |

**Note:** `yup` and `@hookform/resolvers` are listed in `package.json` but validation is implemented with React Hook Form’s built-in rules to keep schemas simple for this scope.

---

## Project Structure

```
src/
├── api/           # Shared Axios instance (base URL, auth interceptor)
├── components/    # Reusable UI (layout shell, form fields, rich text editor)
├── config/        # Environment variables (VITE_API_BASE_URL)
├── pages/         # Route-level screens grouped by feature
├── redux/         # Store, slices, thunks, services, and types
└── routes/        # ProtectedRoute and PublicRoute wrappers
```

- `pages/` — Route screens: `login`, `dashboard`, `test-creation`, `test-tracking`.
- `components/` — Reusable UI: `MainLayout`, `FormInput`, `FormSelect`, `RichTextEditor`, etc.
- `redux/` — State logic so pages stay focused on UI and user flows.

---

## Architecture & Data Flow

### API access pattern

Auth and dashboard operations use Redux thunks; question operations call services directly from the page.

```
Auth / dashboard:
  UI → thunks (loginThunk, fetchTestsThunk, deleteTestThunk)
     → services (authService, testService)
     → Axios → REST API

Questions / publish:
  QuestionCreation / TestCreation pages
     → services (questionService, testService)
     → Axios → REST API
```

- **Slices** — State and synchronous reducers: `auth`, `tests`, `testCreation`, `questionDraft`.
- **Thunks** — Async actions for login and test list/delete (`authThunks`, `testsThunks`).
- **Services** — Thin API wrappers in `redux/services/`: `authService`, `testService`, `questionService`.

### Authentication

- Login stores JWT and user in `localStorage`.
- On app load, `authSlice` rehydrates from `localStorage` so refresh keeps the session.
- Axios request interceptor attaches `Authorization: Bearer <token>` to every request.
- `ProtectedRoute` redirects unauthenticated users to `/login`.
- `PublicRoute` redirects authenticated users away from `/login` to `/dashboard`.

### Multi-step test creation

Test creation spans two routes:

1. **`/test-creation`** (and **`/test-creation/edit/:testId`**) — Test metadata: type, subject, topic, marks, duration, etc.
2. **`/test-creation/questions`** — MCQ authoring per question.

**Draft state in Redux** (`testCreation` + `questionDraft` slices) persists form data when moving between steps.

**Draft-exit API pattern:** On first continue, the app creates a backend test with `status: 'draft'` via `buildDraftExitTestPayload`. The returned `testId` is stored in Redux and used for question CRUD and publish/update.

**Edit mode:** Loads test and questions from the API, maps them into draft shape (`testEdit.utils.ts`), and pre-fills Redux and forms.

### Publish & schedule

On the questions page, `LiveUntilPanel` lets users:

- Publish now or schedule a future publish date/time
- Set how long the test stays live (preset durations or custom end date)

Publish settings are stored in `testCreation` slice and sent to the API on confirm.

### Forms & validation

- **React Hook Form** manages test metadata and per-question MCQ forms.
- **`useFieldArray`** drives the four MCQ option fields.
- Validation uses inline `register` rules (required, min length) and a custom duplicate test-name check.
- Test name duplicate check is debounced (400ms) against the loaded tests list.

### Question authoring

- **`RichTextEditor`** — Custom `contentEditable` component for question and solution HTML (bold, lists, etc.).
- **`mcqCsv.utils.ts`** — Hand-rolled CSV parse/escape for bulk MCQ import and template download.

### Dashboard

- Tests fetched via `fetchTestsThunk` into the `tests` slice.
- Client-side search filters by test name.
- Delete via `deleteTestThunk` with a confirmation modal.
- Edit navigates to `/test-creation/edit/:testId`.

---

## UI & Layout

- **`MainLayout`** — Shared shell for authenticated pages: sidebar, topbar, optional breadcrumb and header action.
- **`FormInput` / `FormSelect`** — Reusable form controls with shared styles from `formFieldStyles.ts`.
- **`TestCard`** — Test summary card used on dashboard and in the publish preview.
- **Tailwind CSS** — Utility classes for layout, spacing, and colors across all screens.

---

## Configuration & Deployment

| Item | Approach |
| --- | --- |
| **API URL** | `VITE_API_BASE_URL` in `.env`; read in `src/config/env.ts`. |
| **Dev server** | Port 3000 in `vite.config.ts`. |
| **Production routing** | `vercel.json` rewrites all paths to `/` so client-side routes work on refresh. |

---

## Trade-offs & Out of Scope

| Topic | Notes |
| --- | --- |
| **No React Query / SWR** | Server data for auth and tests goes through Redux thunks; questions call services from pages. |
| **Client-side auth storage** | `localStorage` + Bearer token only; no refresh-token flow or httpOnly cookies. |
| **Custom editor & CSV** | Fewer dependencies; more maintenance if requirements grow. |
| **Test Tracking** | Route exists in sidebar and router; page is a placeholder with no API integration. |
| **Yup unused** | In `package.json` but not wired; validation uses React Hook Form rules. |

---

## Summary

The app uses React 19, TypeScript, Vite, Redux Toolkit, React Hook Form, Axios, and Tailwind CSS. State is split across four Redux slices, with thunks for auth and dashboard and direct service calls for questions. The core flow is a draft-first, two-step test builder with MCQ authoring, CSV import, and publish/schedule options. Test Tracking is routed but not implemented beyond a placeholder page.
