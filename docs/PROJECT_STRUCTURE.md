# Project structure

```text
src/
  components/             Shared interface components
  context/                 User, language, and progress state
  layouts/                 Public, student, admin, and sign-in layouts
  lib/                     API client, private book uploader, and translations
  pages/                   Public, student, admin, and book pages
  App.jsx                  Browser routes
backend/
  prisma/schema.prisma     PostgreSQL models
  prisma/migrations/      Versioned database changes
  prisma/seed.js          Grades, research candidate, optional admin user
  src/routes/             Express API routes
  src/middleware/         Session and role checks
docs/                     Setup and feature documentation
```

The frontend and API have separate package files and Vercel project roots. The API project root is `backend`.
