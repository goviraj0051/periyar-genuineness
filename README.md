# Periyar University Genuineness Portal

A React and Vite frontend with an Express API and PostgreSQL development setup for the certificate genuineness application workflow. Applicant registration and login use the API; application submission, payments, and staff review are still demo-only and use browser storage.

## Project structure

```text
index.html
src/
  pages/
    applicant/
    staff/
    admin/
  components/
  assets/
    css/
    images/
  App.jsx
  main.jsx
server/
  src/
database/
  database.sql
public/
```

React keeps the applicant, staff, and admin areas as feature folders under `src/pages/`. Shared UI lives in `src/components/`, styles and images in `src/assets/`, API code in `server/src/`, and the database schema in `database/`. This keeps the requested feature separation without adding PHP files to a React project.

## Development phases

1. Requirements and UI foundation
2. Applicant registration, login, and logout
3. Application submission and secure document handling
4. Payment integration, validated payment status, and a separate receipt
5. Staff login, application assignment, dashboard reporting, and admin audit logs
6. Manual Periyar certificate checks, staff remarks, additional-document requests, and verification history
7. Admin-approved authorised response, response number, PDF, and applicant-only download
8. Applicant/staff/admin, payment, upload-security, and database testing; approved website integration and deployment

Verification is manual by university staff; AI-based certificate verification is out of scope. Applicants must only access their own applications and responses, and payment receipts remain separate from final verification responses. Use fictional data only until the university approves real-data collection and deployment.

## Local setup

1. Install dependencies:

   ```sh
   npm install
   ```

2. Copy `.env.example` to `.env` (`Copy-Item .env.example .env` in PowerShell, or `cp .env.example .env` in a POSIX shell), then set a unique local `POSTGRES_PASSWORD`, update `DATABASE_URL` to match it, and replace `JWT_SECRET` with a long random value. Never commit `.env` or paste real credentials into source files.
3. Start Docker Desktop, then start PostgreSQL and the API:

   ```sh
   npm run db:up
   npm run dev:server
   ```

4. In another terminal, start the frontend:

   ```sh
   npm run dev
   ```

   Open the Vite URL (usually `http://localhost:5173/`).

5. Stop PostgreSQL with `npm run db:down`.

The database schema is applied when the PostgreSQL data volume is initialized. To apply schema changes to an existing local database, run the migration manually; do not delete the volume unless you intend to remove its data.

## Demo workflow and data safety

Applicant registration/login and staff login use the API; staff login accepts only staff/admin roles, while public registration creates applicant accounts only. Staff accounts must be provisioned by an administrator. Application submission, payment, and staff review still use demo state in browser `localStorage`, and file inputs retain file names only.

Do not upload real student certificates, identity documents, or personal details. Use fictional data only. Do not use this prototype for real university records before security review and university approval. Keep the repository private unless the university explicitly approves making it public.

## Checks

```sh
npm run build
npm run lint
```
