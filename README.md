# Little Academy

Little Academy is a multilingual education website for Afghan students in Grades 1–12. The project has a React/Vite frontend and an Express, Prisma, and PostgreSQL API.

## Run locally

1. Configure backend/.env using backend/.env.example.
2. In backend/, run npm install, npm run db:deploy, and npm run db:seed.
3. Start the API with npm run dev from backend/.
4. Copy .env.example to .env.local, install root packages if needed, then run npm run dev from the project root.

The local frontend runs at http://localhost:5173; the API runs at http://localhost:3001.

## Build

- Frontend: npm run build
- API schema/client: from backend/, run npm run prisma:validate and npm run prisma:generate.
- API route tests: from backend/, run npm test.

## Project structure

- src/App.jsx — browser routes.
- src/components/ and src/layouts/ — shared interface components and layouts.
- src/lib/api.js — credentialed frontend API client.
- src/pages/BookLibraryPage.jsx — student book library and detail view.
- src/pages/AdminBooksPage.jsx — book, chapter, and lesson management screens.
- backend/src/routes/ — Express API routes.
- backend/prisma/schema.prisma and backend/prisma/migrations/ — PostgreSQL schema and additive migrations.
- docs/ — feature and setup guides.

## Admin sign-in

Open /admin/login. The repository does not contain a default admin password. Set ADMIN_EMAIL and ADMIN_PASSWORD privately in backend/.env, then run npm run db:seed. Passwords are hashed before storage and the browser receives an HTTP-only session cookie.

Student registration and progress are still prototype flows. Do not use the local demo student flow as production authentication.

## Book library

The admin book tools live at /admin/books; the student library lives at /student/books. Published books require English, Dari, and Pashto metadata, a permitted PDF uploaded to Little Academy private storage, and a reviewed rights status. The student reader opens inside the Little Academy layout and saves page progress/bookmarks per student. The Afghan source catalog is generated with `node scripts/build-afghan-textbooks-catalog.mjs` and can be previewed/imported in the existing admin book screen. Imports add draft metadata only; they do not download or publish Ministry PDFs.

See docs/README.md for the current scope and phase plan.

## Vercel

The root project deploys the Vite frontend; the separate Vercel API project uses backend/ as its root. Configure PostgreSQL and admin environment variables privately on the API project and point its allowed frontend origin to the production site. The frontend uses a same-origin /api rewrite to preserve session-cookie behavior; configure its target to the deployed API hostname before release.
