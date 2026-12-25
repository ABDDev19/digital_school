# Little Academy API

Express 5 API for the Little Academy content CMS. It uses Prisma ORM 7 and PostgreSQL. The Vercel API project root is backend.

## Local setup

1. Copy .env.example to .env; configure PostgreSQL and FRONTEND_ORIGINS.
2. Run npm install.
3. Apply the committed schema with npm run db:deploy.
4. Set a private ADMIN_EMAIL and ADMIN_PASSWORD (at least 14 characters), then run npm run db:seed.
5. Start the API with npm run dev; it listens on http://localhost:3001.

GET /api/health checks the API and database connection.

## Routes

- POST /api/auth/login, POST /api/auth/logout, GET /api/auth/me
- GET /api/grades, GET /api/subjects
- GET /api/books, GET /api/books/:slug
- /api/admin/library for protected book and subject catalog operations
- /api/admin/content for the existing generic CMS
- /api/admin/media for media metadata only
- /api/admin/settings and /api/admin/dashboard

Books, chapters, and lessons support CRUD endpoints documented in ../docs/BOOK_LIBRARY.md. API-side role checks protect admin routes. Publishing requires three language translations, reviewed rights, and a permitted PDF in private Little Academy storage. Student book APIs only return locally stored, published books and restrict access to the grade and book language on the account.

External games keep their original URL, optional official embed URL, playback method, and embedding permission in the existing content JSON. Embedded playback requires HTTPS, an admin-marked allowed permission, and an embed host matching the original host or a hostname listed in `GAME_EMBED_ALLOWED_HOSTS`. The frontend's own origin is never accepted as an external embed host. Games with unknown or blocked permission stay external. The app never proxies third-party pages to work around frame restrictions.

## Data and rights

The seed inserts Grade 1–12 and a single official Grade 1 Pashto book candidate as an unpublished, rights-unreviewed draft. It has no student document link. Do not copy or host textbook PDFs unless permission is confirmed. Covers and authorized PDFs use a private Vercel Blob store. The upload route is available only to an administrator, and the API returns a short-lived file URL only through the authenticated in-app reader for eligible books. Catalog metadata is imported in draft batches with stable source IDs; reimport refreshes source verification without replacing admin-edited translations, rights, publication state, or uploaded files.

## Verify

- npm run prisma:validate
- npm run prisma:generate
- npm test
- npm run db:deploy and npm run db:seed only when a PostgreSQL database is configured.

## Deployment

Set the Vercel project root to backend. Configure PostgreSQL, FRONTEND_ORIGINS, `GAME_EMBED_ALLOWED_HOSTS` (only when official embed hosts differ from the original game host), ADMIN_EMAIL, and ADMIN_PASSWORD as private environment variables. Connect a private Vercel Blob store to the API project so `BLOB_STORE_ID` and Vercel OIDC are available; for local uploads, configure `BLOB_READ_WRITE_TOKEN` and `BLOB_STORE_ID`. Apply production schema changes with `npm run db:deploy` before running the seed. Keep the frontend and API URLs within the Vercel configuration; do not commit secrets.
