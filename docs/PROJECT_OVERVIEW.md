# Project overview

Little Academy is an English, Dari, and Pashto learning website for Afghan students in Grades 1–12. Dari and Pashto pages use right-to-left layout.

## Technology

- Frontend: React, Vite, React Router, Tailwind CSS utilities, and shared existing styles.
- API: Node.js and Express 5.
- Data: PostgreSQL through Prisma ORM 7.
- Hosting: separate Vercel projects are prepared for the frontend and API.

## Working now

- Public site and student learning prototype.
- Reusable language picker and translated Little Academy branding.
- Secure API admin sign-in and session handling.
- Structured grades, subjects, books, chapters, and lessons.
- Protected book CMS routes and a student book library that reads published catalog entries.
- Database migration and seed for Grades 1–12.

## Still planned

The student accounts are still a local prototype. Parent profiles, grade authorization for student accounts, AI text/image/voice, AI knowledge indexing, and usage analytics have not been implemented. Book covers and authorized PDFs use private Vercel Blob storage. See [AI tutor](AI_TUTOR.md) for the later plan.
