# S K Ismail Portfolio

Static portfolio frontend with an Express/Mongoose API and admin panel.

## Requirements

- Node.js 24 or later
- MongoDB for persistent data
- Gmail app password for contact email and admin two-factor authentication

## Local Setup

1. Install the locked dependencies with `npm ci`.
2. Copy `.env.example` to `.env` and replace every placeholder. Set a unique session secret, MongoDB URI, admin email/password, and Gmail app password. The admin password must be at least 12 characters in production.
3. Start the backend with `npm start` or `npm run dev`.
4. Open `http://localhost:3000`. The health endpoint is `http://localhost:3000/api/health`.

The server does not create an admin account unless `DEFAULT_ADMIN_EMAIL` and `DEFAULT_ADMIN_PASSWORD` are configured. It never uses a built-in admin password. For production, startup also requires `MONGODB_URI`, `SESSION_SECRET` (at least 32 characters), and working email credentials. Keep `.env` out of GitHub.

## Checks

```sh
npm run check
npm test
npm audit --omit=dev
```

GitHub Actions runs these checks on pushes and pull requests. Pushes to `main` or `master` also deploy the static portfolio to Netlify when the repository secrets `NETLIFY_AUTH_TOKEN` and `NETLIFY_SITE_ID` are configured.

Netlify serves only the static portfolio files; it does not run this Express backend. Deploy the backend separately with the production environment variables above, then configure an API proxy or frontend API base URL for that host before relying on contact, analytics, or admin API routes in production.

## Email Setup

Enable two-step verification on the Google account, create a Gmail app password, and use it as `EMAIL_PASS`. Never commit the app password or print verification codes to logs.
