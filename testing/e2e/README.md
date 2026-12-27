# Frontend end-to-end test (Week 07)

`frontend_e2e.py` drives a real Chrome browser through the SimpliCI frontend while it talks to the real backend and database. It checks 33 user flows (login, registration, validation, upload, history, delete, profile, admin, session handling, responsive layout) and saves screenshots plus a log of every API call in `output/`.

## Run it

1. Start with a fresh database that has only the seed data:
   ```bash
   cd backend
   npm run migrate && npm run seed
   ```
   Set `RATE_LIMIT_ENABLED=false` in `backend/.env`, because the test logs in more than 30 times.
2. Start the backend (`npm run dev` in `backend/`) and the frontend (`npm run dev` in `frontend/`).
3. Install Playwright once and run the test from the repository root:
   ```bash
   pip install playwright
   python -m playwright install chromium
   python testing/e2e/frontend_e2e.py
   ```

Settings: `FRONTEND_URL` (default `http://localhost:5173`), `API_URL` (default `http://localhost:5000/api/v1`), `SHOTS_DIR`, `CHROME_PATH`.

The test registers `utsho@simplici.test` and changes its password to `Simplici@2027`, so run it again only after resetting the database.
