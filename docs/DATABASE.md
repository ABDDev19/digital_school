# Database

PostgreSQL is the selected database and is kept from the existing project setup. Prisma migrations are additive; the book migration does not drop or rewrite the existing CMS, users, media, or audit data.

## Catalog relations

- `Grade` contains one row for each grade number 1–12.
- `Subject` has localized names in `SubjectTranslation`.
- `GradeSubject` links a subject to a grade and prevents duplicate links.
- `Book` belongs to a grade-subject pair and stores content language, edition, publisher, cover/document paths, publication and rights status, external source identity, source/PDF URLs, verification metadata, book type, and cover attribution.
- `BookReadingProgress` and `BookBookmark` connect the existing student `User` identity to a book and page.
- `BookTranslation` contains the title and description in English, Dari, and Pashto.
- `Chapter` belongs to a book; `Lesson` belongs to a chapter. Their translations are stored in separate translation tables.
- `AuditLog` records book, subject, chapter, and lesson changes by the signed-in administrator.

## Apply the migration

For an existing database, apply committed migrations with `npm run db:deploy` from `backend/`. Do not reset or recreate the database. Run `npm run db:seed` afterward to add missing grade rows and the draft source candidate. Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` to also create the administrator. The seed does not replace existing accounts.
