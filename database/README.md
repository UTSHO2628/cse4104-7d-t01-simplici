# SimpliCI Database

PostgreSQL schema for SimpliCI. It implements the ER diagram from Week 04 (`database/schema.dbml` and `documentation/week-04/CSE4104-7D-T01_ERDiagram.pdf`).

## Folder

```
database/
  schema.dbml                  ER model for dbdiagram.io (Week 04)
  migrations/001_init.sql      Creates enums, 7 tables, constraints and indexes
  seed/001_dummy_data.sql      Dummy users and documents for development
```

## How to run

From the `backend` folder, with `DATABASE_URL` set in `.env`:

```bash
npm run migrate    # applies each new SQL file once and records it in schema_migrations
npm run seed       # loads dummy data, safe to run again
```

Supabase: open the project, copy the connection string from Project Settings, Database, put it in `DATABASE_URL` and set `DATABASE_SSL=true`. The same two commands work.

## Tables

| Table | Purpose |
|---|---|
| `users` | Accounts, role (user or admin), language and reading-level defaults, active flag |
| `documents` | One row per uploaded file or pasted text, owned by a user |
| `document_pages` | Text of each page, with the extraction method (text or vision) |
| `simplifications` | AI result for a document: summary, explanation, glossary, action items, alerts, model data |
| `chat_messages` | Questions and grounded answers with citations and verification status |
| `feedback` | Thumbs up or down on a simplification or a chat answer |
| `share_links` | Read-only links with an expiry time and a revoke flag |
| `schema_migrations` | Bookkeeping table of the migration runner |

## Relationships

- `users` 1 to many `documents`, `chat_messages`, `feedback`, `share_links`
- `documents` 1 to many `document_pages`, `simplifications`, `chat_messages`
- `simplifications` 1 to many `feedback`, `share_links`
- `chat_messages` 1 to many `feedback`

Every parent to child relation uses `ON DELETE CASCADE`. Deleting a document removes its pages, simplifications, chat and feedback. Deleting a user removes everything that user owns, which supports the privacy requirement.

## Validation inside the database

- Email is unique, case-insensitive (`users_email_unique` on `lower(email)`).
- Allowed values are enforced with enums: role, language, reading level, domain, source type, status, extraction method, chat role, verification status.
- `users.name` must have at least 2 characters after trimming.
- Page numbers start at 1 and are unique per document. Counts and token numbers cannot be negative.
- `feedback.rating` is 1 or -1. A feedback row points to exactly one target, a simplification or a chat message (`feedback_one_target`). A user can rate each target only once (two partial unique indexes).
- `share_links.token` is unique.

## Dummy data

Created by `npm run seed`. These accounts exist for development only. Change or remove them before any public deployment.

| Email | Password | Role |
|---|---|---|
| admin@simplici.test | Admin@12345 | admin |
| rahim@simplici.test | Password@123 | user |
| nusrat@simplici.test | Password@123 | user |

The seed also adds 2 dummy documents with 5 pages. No real personal or medical data is used.
