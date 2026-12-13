# ManNa frontend

React 19 + TypeScript + Vite client for ManNa's project-based collaboration API. The interface uses
shadcn/ui components built on Base UI primitives and a project-focused sidebar app shell.

## Run

```powershell
npm install
npm run dev
```

The API base URL is read from `VITE_API_URL` and defaults to `http://localhost:5196`.

```powershell
npm run build
npm run lint
```

## Structure

```text
src/
  api.ts              Typed fetch wrapper, session storage, ApiError, 401 handling
  auth.tsx            AuthProvider and useAuth
  projects.tsx        Project list, active project, create/archive helpers
  types.ts            Shared API DTO types
  format.ts           Date and date-input helpers
  lib/utils.ts        cn helper for shadcn components
  components/
    AuthShell.tsx     Split-panel sign-in and registration layout
    Layout.tsx        Sidebar app shell, project switcher, role-aware navigation
    guards.tsx        Auth, project, Admin, and Manager/Admin route guards
    NotificationBell.tsx
    ui.tsx            Shared app wrappers around shadcn primitives
    ui/               shadcn Base UI primitives (button, card, badge, sheet, menu, ...)
  pages/
    Landing.tsx       Public marketing page at /
    Login.tsx, Register.tsx, ForgotPassword.tsx, ResetPassword.tsx
    AccountPassword.tsx  Signed-in password change or first password for Google accounts
    InvitationAccept.tsx, Activate.tsx, AuthCallback.tsx
    ProjectCreate.tsx, ProjectDashboard.tsx, ProjectSettings.tsx
    Tasks.tsx, TaskDetail.tsx
    Members.tsx, Invitations.tsx
    Activity.tsx, Notifications.tsx
```

## Session and project context

- Authentication is a JWT plus `{ token, userId, email, fullName, hasPassword }` stored in
  `localStorage` under `manna_session`. `hasPassword` is false for Google-only accounts, which can set
  a password from `/account/password`.
- The active project ID is stored under `manna_active_project`.
- There is no global role and no active-role selector. The UI reads `currentUserRole` from the active
  project summary, and the API independently enforces every permission.
- A `401` response clears the session, clears the active project, and dispatches
  `manna:unauthorized`. The auth provider reacts by returning the user to the login screen.
- A `403` response is displayed as a normal error without signing the user out.
- Notification changes dispatch `manna:notifications-changed` so the bell unread count refreshes.

## Routes

| Route | Access |
| --- | --- |
| `/` | Public landing page; signed-in visitors get an **Open workspace** action |
| `/login`, `/register` | Signed-out users |
| `/forgot-password`, `/reset-password?token=...` | Anyone; the reset page keeps the token only in the URL |
| `/activate?token=...` | Anyone; exchanges the activation token for a session |
| `/account/password` | Signed-in users; change the password or set one for a Google account |
| `/invitations/accept?token=...` | Anyone; the token is kept only in the URL and never persisted |
| `/projects/new` | Signed-in users; creates a project and makes the creator its Admin |
| `/dashboard` | Active project members |
| `/tasks`, `/tasks/:id` | Active project members |
| `/members` | Active project members; Admin controls are role-aware |
| `/activity` | Project Admin or Manager |
| `/invitations`, `/settings` | Project Admin |
| `/notifications` | Signed-in users |

`RequireProject` sends users without a project to project creation. `RequireAdmin` and
`RequireManagerOrAdmin` prevent unauthorized pages from rendering, while the API remains the source
of truth for authorization.

## Invitation acceptance

The invitation link contains a single-use token in the query string. The page previews the invitation
anonymously. If the visitor is signed out, they are sent to login or registration with the full
invitation URL preserved as the post-login destination. If the signed-in email does not match the
invited email, the page explains the mismatch and offers to switch accounts. On success the project
is selected and the user lands on its dashboard.

## Development email

The backend does not send real email in development. Invitation, activation, password reset, and
password changed messages are written to the backend `email-outbox` folder, and the UI reports the
delivery result returned by the API. Copy the link from the newest outbox file to test acceptance,
activation, or password reset.
