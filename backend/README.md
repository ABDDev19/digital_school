# Digital School API

The CMS and application API for Digital School. It uses Express 5, Prisma ORM 7, and PostgreSQL. The project is structured as a separate Vercel Express service; set the Vercel project root to `backend` when it is ready to deploy.

## Local setup

1. Copy `.env.example` to `.env` and set `DATABASE_URL` to your PostgreSQL connection string. If your provider offers a pooled runtime connection, set `DATABASE_URL_POOLED`; if it offers a separate direct migration connection, set `DIRECT_URL`.
2. Install dependencies with `npm install`.
3. Create the database tables with `npm run db:migrate -- --name init`.
4. Set a strong `ADMIN_PASSWORD` in `.env`, then run `npm run db:seed`.
5. Start the API with `npm run dev`.

The development server listens on `http://localhost:3001`. `GET /api/health` checks both the API and the database connection.

## Main routes

- `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`
- `GET /api/content?lang=en|fa|ps` for published, language-specific content
- `/api/admin/content` for protected content management
- `/api/admin/media` for media metadata (storage/upload integration comes later)
- `/api/admin/settings` for editable site settings
- `GET /api/admin/dashboard` for CMS counts

CMS content supports pages, site sections, subjects, chapters, lessons, quizzes, and games. Draft content can be saved with partial translations; publishing requires English, Dari, and Pashto. Public APIs return only published content and never return the private content `data` field.

Admin passwords are hashed before storage. Login sessions use random tokens stored as hashes in PostgreSQL and are sent in HTTP-only cookies. No default administrator password is included in source code.

## Deployment

Deploy this directory as its own Vercel project with the project root set to `backend`. The root `index.js` is the Vercel Express entry point. Prisma Postgres provides `DATABASE_URL` for migrations and `DATABASE_URL_POOLED` for application traffic; the API prefers the pooled URL at runtime. Set `FRONTEND_ORIGINS` to the deployed website origin and add the administrator bootstrap credentials as private environment variables. Apply production schema changes with `npm run db:deploy`; do not use development migrations against production.
