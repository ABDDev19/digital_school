# Digital School

Digital School is a frontend-only React and Vite prototype for students in Grades 1-12. It includes public pages, student learning screens, admin screens, reusable interface components, and English, Dari, and Pashto language support.

## Run locally

```bash
npm install
npm run dev
```

Create a production build with `npm run build`.

## Project structure

- `src/App.jsx` - application routes and provider setup.
- `src/pages/` - public, authentication, student, admin, and not-found pages.
- `src/layouts/` - shared public, authentication, student, and admin layouts.
- `src/components/` - reusable buttons, fields, branding, language picker, and other UI components.
- `src/context/AppContext.jsx` - demo user state, language preference, progress, and shared UI state.
- `src/i18n.js` and `src/i18nContent.js` - interface translations, localized copy, and right-to-left support.
- `src/theme.css` and `src/index.css` - brand styling, responsive layouts, and animation.
- `src/data.js` - sample subjects, lessons, games, quiz questions, and students.

## Deploy on Vercel

This is a Vite single-page app. Vercel uses `npm run build` and the `dist` output. The root `vercel.json` rewrites deep links to `index.html` so React Router pages also load when opened directly.

To connect GitHub, import this repository as a new Vercel project and deploy it. Future pushes to the production branch will trigger deployments.

## Demo sign-in

- Student: use any email address and a password with at least six characters, or create an account from the registration page.
- Admin: `admin@digitalschool.demo` / `School2026!`

These are UI demonstration flows. Authentication is stored in browser local storage and is not secure. No passwords are saved. Student progress and language preferences use local demo state; admin content and media are in-memory demo data.

## Frontend scope

The website has no backend connection. Demo forms do not send email or upload data to a server. Admin lists support in-page create, edit, preview, and delete actions. Student quizzes, games, lesson completion, and progress screens use sample experiences.
