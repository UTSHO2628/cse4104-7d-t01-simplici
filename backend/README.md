# SimpliCI Backend

REST API for SimpliCI, built with Node.js, Express and PostgreSQL. This is the Week 06 backend: project setup, database connection, authentication (JWT and bcrypt), user and document APIs, admin APIs, validation and error handling.

## Technology

| Area | Choice |
|---|---|
| Runtime and framework | Node.js 20 or newer, Express 5 (ES modules) |
| Database | PostgreSQL (Supabase in deployment), `pg` driver |
| Authentication | JWT (HS256) and bcrypt password hashing |
| Validation | Zod |
| File upload | Multer (memory storage), PDF page count with pdf-lib |
| Security | Helmet, CORS allow-list, rate limiting, magic-byte file type check |
| Testing | `node:test`, Supertest, PGlite (in-memory PostgreSQL) |

## Folder structure

```
backend/
  src/
    app.js                 Express app: middleware order and routers
    server.js              Starts the server, graceful shutdown
    config/env.js          Environment variables, validated with Zod
    db/                    Connection (index.js), migration runner, seed runner
    middleware/            auth, error handler, rate limit, request logger, validate
    modules/
      auth/                register, login, logout
      users/               profile, settings, change password, delete account
      documents/           upload, list, details, pages, file link, delete
      admin/               users list, activate or deactivate, usage statistics
    storage/               local and Supabase file storage drivers
    utils/                 errors, ids, jwt, pagination, password
  tests/                   58 automated tests
  .env.example             Environment variable template
```

## Setup

1. Install dependencies.
   ```bash
   cd backend
   npm install
   ```
2. Create the environment file and fill in your values. Use a long random `JWT_SECRET`.
   ```bash
   cp .env.example .env
   ```
3. Create the tables and load the dummy data. The commands are safe to run more than once.
   ```bash
   npm run migrate
   npm run seed
   ```
4. Start the server and open `http://localhost:5000/api/v1/health`.
   ```bash
   npm run dev
   ```

For Supabase, set `DATABASE_URL` to the connection string from Project Settings, Database, and set `DATABASE_SSL=true`.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Start with automatic restart |
| `npm start` | Start normally |
| `npm run migrate` | Apply new SQL files from `../database/migrations` |
| `npm run seed` | Load dummy users and documents from `../database/seed` |
| `npm test` | Run all automated tests |

## API summary

Base path: `/api/v1`. Protected routes need `Authorization: Bearer <token>`. API ids match `documentation/week-04/CSE4104-7D-T01_APIStructure.pdf`.

| ID | Method and path | Access | Purpose |
|---|---|---|---|
| API-32 | `GET /health` | Public | Server and database status |
| API-01 | `POST /auth/register` | Public | Create a user account |
| API-02 | `POST /auth/login` | Public | Log in and receive a JWT |
| API-03 | `POST /auth/logout` | User | End the session (the client discards the token) |
| API-04 | `GET /users/me` | User | Get own profile |
| API-05 | `PATCH /users/me` | User | Update name, language, reading level |
| API-06 | `POST /users/me/password` | User | Change password |
| API-07 | `DELETE /users/me` | User | Delete own account and files |
| API-08 | `POST /documents` | User | Upload a PDF or image, or send pasted text |
| API-09 | `GET /documents` | User | List own documents (search, filters, paging) |
| API-10 | `GET /documents/:id` | User | Document details |
| API-11 | `GET /documents/:id/pages` | User | Page texts |
| API-12 | `GET /documents/:id/file` | User | Short-lived link to the original file |
| API-13 | `DELETE /documents/:id` | User | Delete a document and its data |
| API-30 | `GET /admin/users` | Admin | List users (no passwords) |
| API-31 | `PATCH /admin/users/:id` | Admin | Activate or deactivate a user |
| API-26 | `GET /admin/stats` | Admin | Totals and daily counts |

Simplification, chat, feedback, sharing and AI quality endpoints (API-14 to API-25, API-27 to API-29) are built in Weeks 08 and 09.

## Authentication workflow

1. `POST /auth/register` stores the user with a bcrypt hash. The role is always `user`.
2. `POST /auth/login` checks the password and returns a signed JWT (7 days by default).
3. The client sends the token in the `Authorization` header.
4. The `authenticate` middleware verifies the token and loads the user from the database on every request, so a deactivated account loses access immediately.
5. `requireRole("admin")` protects the admin routes.

## Error format

Every error uses the same JSON shape.

```json
{ "error": { "code": "VALIDATION_ERROR", "message": "domain must be academic, medical or policy", "details": [ { "field": "domain", "issue": "domain must be academic, medical or policy" } ] } }
```

| Status | Codes |
|---|---|
| 400 | `VALIDATION_ERROR`, `INVALID_JSON`, `INVALID_FILE`, `WRONG_CURRENT_PASSWORD` |
| 401 | `UNAUTHORIZED`, `INVALID_TOKEN`, `INVALID_CREDENTIALS` |
| 403 | `FORBIDDEN`, `ACCOUNT_DEACTIVATED` |
| 404 | `NOT_FOUND` (also used for another user's resources) |
| 409 | `EMAIL_EXISTS`, `CONFLICT` (duplicate value or missing related record from the database) |
| 413 | `FILE_TOO_LARGE` |
| 415 | `UNSUPPORTED_FILE_TYPE` |
| 429 | `RATE_LIMITED` |
| 500 | `INTERNAL_ERROR` (no internal details are sent to the client) |

## Testing

```bash
npm test
```

The suite has 58 tests. It runs the real SQL migration on an in-memory PostgreSQL (PGlite) and calls the API with Supertest. It covers registration, login, tokens, profile, password change, account deletion, document upload (PDF, PNG, text, fake files, size limit), ownership rules, admin access, validation errors and database failure handling. `tests/database.test.js` checks the database rules directly: unique email, enums, foreign keys, check constraints, unique feedback and cascade deletes.

The API was also run against a real PostgreSQL 16 server and with the Postman collection in `../postman/` (31 requests, 60 checks). For repeated Postman runs within 15 minutes set `RATE_LIMIT_ENABLED=false` in `.env`, because login and register are limited to 30 attempts per 15 minutes.

## Known limitations (Week 06)

- The database connection, migration and seed were tested on Supabase (Session pooler). The Supabase file storage driver is written but not yet tested; tests use local storage.
- Text extraction, simplification, chat and the Gemini integration start in Week 08.
- Logout is stateless: the server accepts the request and the client deletes the token. Token revocation is not implemented.
