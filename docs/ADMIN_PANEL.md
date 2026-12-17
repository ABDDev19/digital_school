# Admin panel

The admin sign-in route is `/admin/login`. It authenticates against `POST /api/auth/login` and uses a server-validated, HTTP-only session cookie. There is no default administrator password in the repository. Create the first admin by setting `ADMIN_EMAIL` and a password of at least 14 characters in the backend environment, then run `npm run db:seed`.

The Book Library screen is at `/admin/books`. It supports localized book and subject metadata, grade and subject assignment, draft/published/archive state, rights review, cover image uploads, authorized PDF uploads or HTTPS links, and chapter and lesson create/edit/delete. Uploads use private Vercel Blob storage. Publish actions are checked by the backend.

Other dashboard lists and reporting screens still use prototype data. They are not database CMS features yet.
