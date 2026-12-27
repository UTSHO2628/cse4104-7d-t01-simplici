# SimpliCI

**An AI-Based Intelligent Platform for Simplifying Complex Information**

CSE 4104 Software Development III | Northern University of Business and Technology, Khulna  
Instructor: Md. Riaz Mahmud, Assistant Professor, Department of CSE

> Status: Week 07 (React frontend connected to the backend: all 17 API endpoints, authentication flow, Bangla and English interface). The AI pipeline starts in Week 08.

## Team Information

| Item | Details |
|---|---|
| Team Name | CSE4104-7D-T01 |
| Section | 7D |
| Project Title | SimpliCI: An AI-Based Intelligent Platform for Simplifying Complex Information |
| Team Leader | Utsho Kumar Dey |

| No. | Name | Student ID | Role |
|---|---|---|---|
| 1 | Utsho Kumar Dey | 11230321321 | Team Leader, architecture, AI Integration Lead, GitHub, weekly reports |
| 2 | Md. Adnun Ahemed Methun | 11230321315 | Backend Developer |
| 3 | Madhurjoo Dam | 11230321347 | Frontend Developer |
| 4 | Mst Amena Akter Akhi | 11230321322 | Database Developer |

## Project Description

Students, patients and citizens regularly receive documents they cannot easily understand: research papers, medical reports, policies and official notices. They are long, technical and usually in formal English.

SimpliCI lets a user upload a PDF or image, or paste text. The AI converts it into a simple explanation in **Bangla or English** at a chosen **reading level**. The user can then ask questions that are answered **only from the document**, with page citations. The backend checks the quoted evidence against the real document text before showing an answer.

SimpliCI explains documents. It does not give medical, legal or financial advice. Only dummy documents are used for development and testing.

## Objectives

- Simplify PDF files, images and pasted text into Bangla or English at a selectable reading level
- Provide domain-aware simplification for Academic, Medical Report and Policy or Notice documents
- Answer questions only from the uploaded document, with page citations and a clear "not found" response
- Reduce made-up answers by checking the AI's quoted evidence against the source text
- Help users act on a document by extracting deadlines, amounts, obligations and warnings
- Collect feedback and give admins visibility into usage and AI quality
- Deliver a complete, tested, deployed and documented system within one semester

## Features

**Core platform (MVP)**
- [x] F1 Registration and login (JWT, bcrypt), roles: User and Admin (backend Week 06, frontend Week 07)
- [x] F2 Document input: PDF upload, image upload, pasted text (upload Week 06 and 07; text extraction from PDF and images in Week 08)
- [ ] F3 Simplification modes: summary, simple explanation, key terms glossary, action items
- [ ] F4 Language (Bangla or English) and reading level (Beginner or University)
- [ ] F5 Domain presets: Academic, Medical Report, Policy or Notice
- [ ] F6 Chat with document: grounded answers, page citations, "not found" response
- [ ] F7 History dashboard with thumbs up or down feedback
- [ ] F8 Admin dashboard: users, usage, feedback

**Differentiators**
- [ ] W1 Evidence verification (cited quote is checked against the source page)
- [ ] W2 Split-view reader with source highlighting
- [ ] W3 Smart Alerts: deadlines, amounts, obligations, warnings
- [ ] W4 Hover glossary for key terms
- [ ] W5 Read aloud in Bangla or English
- [ ] W6 Export to PDF and read-only share link
- [x] W7 Privacy controls: delete document and data (Week 07)
- [ ] W8 AI quality analytics for admins

**Stretch (one, decided at Week 09):** multi-document search with pgvector RAG, or quiz and viva practice.

## Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React (Vite), Tailwind CSS, React Router, Axios, Recharts |
| Backend | Node.js, Express.js, Zod, Multer, Helmet |
| Database | PostgreSQL on Supabase (Postgres and Storage only) |
| Authentication | Custom JWT with bcrypt |
| AI | Google Gemini API (model set in `GEMINI_MODEL`), pdf-parse or pdfjs-dist, Gemini vision for scans |
| Deployment | Vercel (frontend), Render (backend), Supabase |
| Tools | GitHub, Postman, Figma, draw.io, dbdiagram.io |

## AI Workflow

```mermaid
flowchart LR
  A[Upload PDF, image or text] --> B[Extract text page by page]
  B --> C[Build prompt: domain, level, language]
  C --> D[Gemini returns structured JSON]
  D --> E[Validate JSON schema]
  E --> F[Verify evidence against source page]
  F --> G[(PostgreSQL)]
  G --> H[React UI]
```

## Documentation

| Week | Document | Location |
|---|---|---|
| 02 | Proposal, Team Information Sheet, Project Plan | `documentation/week-02/` |
| 03 | SRS, Use Case Diagram, ER Diagram, Architecture Diagram | `documentation/week-03/` |
| 04 | System Design Document, API Structure | `documentation/week-04/` |
| 04 | Individual diagrams (architecture, ER, use case, activity, AI workflow) | `diagrams/` |
| 05 | UI/UX Design Document (wireframes, user flow, roadmap, task distribution, stack) | `documentation/week-05/` |
| 05 | Wireframes, user flow, colour palette | `documentation/week-05/design/`, `design/` |
| 06 | Backend Progress Report, Database Design | `documentation/week-06/` |
| 06 | Postman collection and sample file | `postman/` |
| 07 | Frontend Progress Report, UI Screenshots | `documentation/week-07/` |
| 07 | Screenshots of the running application (desktop, tablet, mobile) | `screenshots/week-07/` |
| 07 | Frontend end-to-end test and sample documents | `testing/` |

Editable diagram sources are in `documentation/week-03/diagram-sources/` (draw.io, DBML) and `diagrams/sources/` (Graphviz DOT). The database schema for dbdiagram.io is in `database/schema.dbml`.

## API Overview

REST API under `/api/v1`, JWT in the `Authorization: Bearer` header. Full specification: `documentation/week-04/CSE4104-7D-T01_APIStructure.pdf`. Design overview: `documentation/week-04/CSE4104-7D-T01_SystemDesign.pdf`. Backend details: `backend/README.md`.

**Implemented in Week 06: 17 of the 32 planned endpoints** (auth, users, documents, admin users and stats, health). **Since Week 07 the frontend uses all 17 of them** (details: `frontend/README.md`). The rest are planned for Weeks 08 and 09.

| Group | Endpoints |
|---|---|
| Auth and profile (done) | `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `GET/PATCH/DELETE /users/me`, `POST /users/me/password` |
| Documents (done) | `POST /documents`, `GET /documents`, `GET/DELETE /documents/:id`, `GET /documents/:id/pages`, `GET /documents/:id/file` |
| Simplification | `POST/GET /documents/:id/simplifications`, `GET /simplifications/:id`, `GET /simplifications/:id/export` |
| Chat | `POST/GET/DELETE /documents/:id/chat` |
| Feedback | `POST /feedback` |
| Sharing | `POST/GET /simplifications/:id/share-links`, `DELETE /share-links/:id`, `GET /shared/:token` |
| Admin | `GET /admin/stats` (done), `/admin/feedback/summary`, `/admin/ai-quality`, `/admin/feedback`, `GET /admin/users` (done), `PATCH /admin/users/:id` (done) |
| System (done) | `GET /health` |

## Repository Structure

```
frontend/        React (Vite) application (Week 07)
backend/         Node.js and Express API (Week 06)
ai/              Prompt templates and JSON schemas
database/        Schema (schema.dbml), SQL migrations, seed data
documentation/   Weekly documents (week-02 to week-06, ...)
diagrams/        Architecture, ER, use case, activity and AI workflow diagrams (PDF and sources)
design/          User flow and colour palette (wireframes: documentation/week-05/design/)
screenshots/     UI screenshots for README and reports
presentation/    Slides and demo material
postman/         Postman collection, environment and sample file
testing/         Frontend end-to-end test, sample documents; later test cases and AI test set
```

## Project Setup

The backend is available from Week 06 and the frontend from Week 07. These are the setup steps every team member follows.

**Requirements**
- Git, Node.js (current LTS) with npm, VS Code, Postman
- Accounts: GitHub, Supabase, Google AI Studio (Gemini API key). Render and Vercel are used for deployment in Week 11.

**Steps**
1. Clone the repository and open it in VS Code.
   ```bash
   git clone https://github.com/UTSHO2628/cse4104-7d-t01-simplici.git
   cd cse4104-7d-t01-simplici
   ```
2. Create the backend environment file from the example and fill in your own values (details in `backend/README.md`).
   ```bash
   cp backend/.env.example backend/.env
   ```
   Backend variables: `PORT`, `CLIENT_ORIGIN`, `DATABASE_URL`, `DATABASE_SSL`, `JWT_SECRET`, `STORAGE_DRIVER`, `SUPABASE_URL`, `SUPABASE_SERVICE_KEY`, `GEMINI_API_KEY`, `GEMINI_MODEL`, `MAX_FILE_MB`, `MAX_PAGES`.
   ```bash
   cp frontend/.env.example frontend/.env
   ```
   Frontend variables: `VITE_API_BASE_URL` (for example `http://localhost:5000/api/v1`), `VITE_MAX_FILE_MB`, `VITE_MAX_TEXT_CHARS`.
3. Database: create a Supabase project (or use a local PostgreSQL), put its connection string in `DATABASE_URL`, then create the tables and load the dummy data.
   ```bash
   cd backend && npm install
   npm run migrate
   npm run seed
   ```
4. Start the backend and check `http://localhost:5000/api/v1/health`.
   ```bash
   npm run dev
   ```
5. Run the automated tests (58 tests, no database setup needed).
   ```bash
   npm test
   ```
6. Test the API with Postman: import `postman/CSE4104-7D-T01_APICollection.json`, set `baseUrl` if needed and run the collection.
7. Start the frontend in a second terminal and open `http://localhost:5173`. Dummy logins: `admin@simplici.test` / `Admin@12345`, `rahim@simplici.test` / `Password@123`.
   ```bash
   cd frontend && npm install && npm run dev
   ```
8. Run the frontend unit tests with `npm test` in `frontend/` (23 tests). The browser end-to-end test is described in `testing/e2e/README.md`.

Never commit `.env` files or API keys. Use dummy documents only; never real private or medical records.

## Deployment Link

To be added in Week 11.

## UI Design (Wireframes)

Wireframes of 17 screens, drawn with the colour palette of the final interface, are in `documentation/week-05/design/wireframes/`. Examples:

| Dashboard | Result (split view) |
|---|---|
| ![Dashboard](documentation/week-05/design/wireframes/png/04_dashboard.png) | ![Result](documentation/week-05/design/wireframes/png/07_result.png) |

| Chat with document | Admin: AI quality |
|---|---|
| ![Chat](documentation/week-05/design/wireframes/png/08_chat.png) | ![AI quality](documentation/week-05/design/wireframes/png/15_admin_quality.png) |

## Running Application (Week 07)

Screenshots of the React frontend working with the real backend. All 44 screenshots are in `screenshots/week-07/`.

| Dashboard | Document (split view) |
|---|---|
| ![Dashboard](screenshots/week-07/04_dashboard.png) | ![Document](screenshots/week-07/06_document_pdf_split_view.png) |

| Admin dashboard | Mobile |
|---|---|
| ![Admin dashboard](screenshots/week-07/14_admin_dashboard.png) | ![Mobile dashboard](screenshots/week-07/m03_dashboard.png) |

## Team Workflow

- Branches: `main` (stable), `development`, `frontend`, `backend`, `ai-integration`
- No direct pushes to `main`. Use pull requests with at least one reviewer.
- Commit messages are meaningful, for example `Added JWT authentication`. See `CONTRIBUTING.md`.

## Development Roadmap

| Week | Work | Responsible |
|---|---|---|
| 05 | UI/UX design, user flow, roadmap, task distribution (done) | Madhurjoo, all review |
| 06 | Scaffolding, database schema, authentication and upload API (done) | Utsho, Amena, Methun |
| 07 | Frontend pages and API integration (done) | Madhurjoo, Methun |
| 08 | AI pipeline: extraction, prompts, Gemini client, grounded chat | Utsho, Methun, Madhurjoo |
| 09 | Feature completion: verification, alerts, glossary, split view, export, share, admin; MVP freeze | All |
| 10 | Testing and debugging | All |
| 11 | Deployment (Vercel, Render, Supabase) | Utsho, Methun |
| 12 | Documentation | All |
| 13 | Presentation preparation | All |
| 14 | Final presentation and viva | All |

## Team Responsibilities

| Member | Role | Branch | Main modules |
|---|---|---|---|
| Utsho Kumar Dey | Team Leader, AI Integration Lead | `ai-integration` | Scaffolding, AI pipeline, evidence verification, deployment |
| Md. Adnun Ahemed Methun | Backend Developer | `backend` | Authentication, upload, chat, share, export and admin APIs |
| Madhurjoo Dam | Frontend Developer, UI/UX Designer | `frontend` | Wireframes, all React pages, split view, charts |
| Mst Amena Akter Akhi | Database Developer | `development` | Schema, migrations, analytics queries, test data |

Details: `documentation/week-05/CSE4104-7D-T01_UIDesign.pdf` and `documentation/week-02/CSE4104-7D-T01_ProjectPlan.pdf`.
