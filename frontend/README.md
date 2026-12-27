# SimpliCI Frontend

React (Vite) single-page application of SimpliCI, connected to the SimpliCI REST API. This is the Week 07 frontend: all major screens of the Week 05 design, backend integration, authentication flow, form validation, responsive layout and a Bangla and English interface.

Owner: Madhurjoo Dam (Frontend Developer). Integration support: Md. Adnun Ahemed Methun. Review: Utsho Kumar Dey.

## Technology

| Area | Choice |
|---|---|
| Framework | React 19 with Vite |
| Routing | React Router (protected and admin routes, lazy-loaded pages) |
| Styling | Tailwind CSS 4 with the Week 05 colour palette |
| HTTP client | Axios with request and response interceptors |
| Charts | Recharts (admin dashboard) |
| Icons and fonts | lucide-react, Inter and Noto Sans Bengali (self-hosted, no external requests) |
| Tests | Vitest (unit tests), Playwright (end-to-end test in `../testing/e2e/`) |

## Setup

1. Start the backend first (see `../backend/README.md`) and check `http://localhost:5000/api/v1/health`.
2. Install and configure the frontend.
   ```bash
   cd frontend
   npm install
   cp .env.example .env
   ```
   | Variable | Meaning |
   |---|---|
   | `VITE_API_BASE_URL` | Address of the API, for example `http://localhost:5000/api/v1` |
   | `VITE_MAX_FILE_MB` | Upload size limit shown and checked in the browser (same as the backend `MAX_FILE_MB`) |
   | `VITE_MAX_TEXT_CHARS` | Pasted text limit (same as the backend `MAX_TEXT_CHARS`) |
3. Start the development server and open `http://localhost:5173`.
   ```bash
   npm run dev
   ```
   The backend must allow this address in `CLIENT_ORIGIN` (default `http://localhost:5173`).

Dummy accounts from the seed data: `admin@simplici.test` / `Admin@12345` (Admin), `rahim@simplici.test` and `nusrat@simplici.test` / `Password@123` (User).

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Development server with hot reload |
| `npm run build` | Production build in `dist/` |
| `npm run preview` | Serve the production build on port 4173 |
| `npm test` | Run the 23 unit tests |

## Folder structure

```
frontend/
  src/
    api/            client.js (Axios, token, error format), services.js (one function per API)
    context/        AuthContext (session), LanguageContext (Bangla and English), ToastContext (messages)
    routes/         guards.jsx: ProtectedRoute, admin role check, GuestRoute
    layouts/        AppLayout: top bar, sidebar, mobile bottom navigation
    components/     shared pieces (document list, error boundary) and ui/ (button, form fields, dialog, badges, pagination)
    pages/          Landing, Login, Register, Dashboard, NewDocument, DocumentView, Chat, History, Profile, admin/
    i18n/           en.js and bn.js interface texts
    utils/          validation rules, JWT helpers, formatting, data loading hook
    tests/          unit tests
  public/           favicon
  vercel.json       sends every path to index.html on Vercel (Week 11)
```

## Pages

| Route | Page | Access | Wireframe |
|---|---|---|---|
| `/` | Landing page with live server status | Everyone | S01 |
| `/login` | Login | Visitors | S02 |
| `/register` | Registration | Visitors | S03 |
| `/dashboard` | Dashboard: greeting, quick upload, counts, recent documents | User | S04 |
| `/documents/new` | New document: upload or paste, document type, language, level | User | S05 |
| `/documents/:id` | Document view: original file or text beside the result panel | User | S07 |
| `/documents/:id/chat` | Chat with document | User | S08 |
| `/history` | History: search, filters, paging, open, chat, delete | User | S09 |
| `/profile` | Profile, preferences, password, delete account | User | S12 |
| `/admin` | Admin dashboard: totals and activity chart | Admin | S13 |
| `/admin/users` | User management: search, filters, deactivate, reactivate | Admin | S14 |
| any other | 404 page; admin pages show 403 to normal users | | S17 |

## API integration

Every screen loads its data from the backend; there is no hard-coded data. All calls go through `src/api/services.js`.

| API | Request | Used by |
|---|---|---|
| API-01 to API-03 | `POST /auth/register`, `/auth/login`, `/auth/logout` | Register, Login, account menu |
| API-04 to API-07 | `GET`, `PATCH`, `DELETE /users/me`, `POST /users/me/password` | Session restore, Profile |
| API-08 to API-13 | `POST`, `GET /documents`, `GET`, `DELETE /documents/:id`, `/pages`, `/file` | New Document, Dashboard, History, Document view |
| API-26, API-30, API-31 | `GET /admin/stats`, `GET /admin/users`, `PATCH /admin/users/:id` | Admin pages |
| API-32 | `GET /health` | Landing page |

The simplification and chat endpoints (API-14 to API-20) are built in Week 08. The Document view and Chat pages already show where their results will appear.

## Authentication flow

1. Login sends the email and password to `POST /auth/login` and receives a JWT.
2. The token is stored in `localStorage` and added to every request as `Authorization: Bearer <token>` by an Axios interceptor.
3. After a page reload, `GET /users/me` checks the saved token and loads the profile.
4. `ProtectedRoute` sends visitors to Login and returns them to the requested page after login. Admin pages check the role and show a 403 page to normal users.
5. A `401` response, a deactivated account (`403 ACCOUNT_DEACTIVATED`) or the expiry time of the token ends the session automatically and opens Login with a message.
6. Logout calls `POST /auth/logout` and removes the token.

## Testing

```bash
npm test
```

23 unit tests check the validation rules, the JWT helpers and that every Bangla text exists for every English text. The browser end-to-end test (33 flows against the real backend) is in `../testing/e2e/`.
