# Development guide

## Prerequisites

- Node.js 22.18 or later.
- A PostgreSQL database.
- One terminal for the API and one for the frontend.

## Local setup

1. Copy `backend/.env.example` to `backend/.env` and set `DATABASE_URL`. Set `DIRECT_URL` if the database provider supplies a separate migration URL.
2. From `backend/`, install packages and apply migrations: `npm install`, then `npm run db:deploy`.
3. Add `ADMIN_EMAIL` and a strong `ADMIN_PASSWORD` in `backend/.env`, then run `npm run db:seed`.
4. Start the API in `backend/` with `npm run dev` (port 3001).
5. In the root, leave `VITE_API_URL` blank to use the Vite `/api` proxy to `http://localhost:3001`, then run `npm run dev` (port 5173).

The Vite proxy keeps API and admin-session requests on the frontend origin during local development. Keep `http://localhost:5173` in `FRONTEND_ORIGINS` for direct API requests.

To test uploads locally, connect the API project to a private Vercel Blob store and provide `BLOB_STORE_ID` and `BLOB_READ_WRITE_TOKEN` in the backend environment. In Vercel, the connected store supplies the store ID and OIDC access automatically.

## Verify changes

- Root frontend: `npm run build`.
- Backend: `npm run prisma:validate`, `npm run prisma:generate`, `npm test`.
- When a PostgreSQL database is available: run `npm run db:deploy`, `npm run db:seed`, sign in at `/admin/login`, create a draft book, upload a permitted cover or PDF, and verify that the book does not appear in `/student/books` until it has complete translations, approved rights, and a document.

## Vercel

The frontend project uses the repository root; the API project uses `backend/`. Configure PostgreSQL environment variables on the API project and `FRONTEND_ORIGINS` for the deployed site. The frontend `/api` same-origin rewrite must target the production API hostname so browser session cookies remain first-party. Apply production migrations with `npm run db:deploy` before seeding the administrator. Do not place database passwords in the repository or chat.
