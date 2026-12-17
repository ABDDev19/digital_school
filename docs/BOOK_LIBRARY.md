# Book library

The book catalog is relational PostgreSQL data. Grades 1–12 are created by the seed. A subject is reused across grades through `GradeSubject`.

## Book fields

Books include a URL-safe slug, grade, subject, content language, edition and publication details, optional cover and authorized PDF uploads or HTTPS links, source information, rights review, draft/published/archive status, sort order, and localized title/description. Private uploaded files use Vercel Blob; the database stores only their storage paths. Chapters and lessons have their own statuses and localized titles, summaries, and lesson text.

## Publishing checks

- A published book needs an English, Dari, and Pashto title.
- A published book needs an approved PDF or HTTPS link and a reviewed rights status.
- An unreviewed document link cannot be saved.
- PDF uploads require confirmed permission or public-domain status. Link-only materials use the official HTTPS link instead of an uploaded copy.
- Cover and PDF upload tokens are issued only to an authenticated administrator. Student file access is restricted to published books and the student account's grade; private files are delivered through short-lived signed URLs.
- Public routes return only published books and matching translations.
- Authenticated student requests are restricted to the grade on the student account. Student account and registration improvements are planned for Phase 4.

## API

- `GET /api/grades?lang=en|fa|ps`
- `GET /api/subjects?lang=en|fa|ps&grade=1`
- `GET /api/books?lang=en|fa|ps&grade=1&subject=slug&contentLanguage=ps&q=...`
- `GET /api/books/:slug?lang=en|fa|ps`
- `GET /api/books/:slug/cover` and `GET /api/books/:slug/document` resolve approved private files for published books.
- `POST` and `DELETE /api/admin/library/upload` issue private upload URLs and remove unused files. Administrator authentication is required.
- `GET /api/admin/library`
- `POST /api/admin/library/subjects`
- `POST /api/admin/library/books`; `GET`, `PATCH`, and `DELETE /api/admin/library/books/:id`
- `POST /api/admin/library/books/:bookId/chapters`; `PATCH` and `DELETE /api/admin/library/chapters/:id`
- `POST /api/admin/library/chapters/:chapterId/lessons`; `PATCH` and `DELETE /api/admin/library/lessons/:id`

Catalog routes accept an authenticated `ADMIN` or `EDITOR` session. Uploads and destructive actions require the `ADMIN` role. API validation is enforced on the server.

## Research candidate

The seed adds the official Grade 1 Pashto book titled “ښوونځی” as a **draft** with `UNREVIEWED` rights and no student-facing document link. The source metadata lists Kabul and 1398 SH. An official PDF notes printing and distribution restrictions, so the seed does not copy or serve that PDF. An administrator must review the source and obtain/confirm permission before publishing it: [Ministry of Education Grade 1 Pashto book](https://www.moe.gov.af/sites/default/files/2020-03/G1-Ps-Pashto.pdf).
