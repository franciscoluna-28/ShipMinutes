# Auth

Single-user auth configured from environment variables. Auth is required by
default; there is no user table. Start by copying `backend/.env.example` to
`backend/.env`.

## Settings

```dotenv
AUTH_ENABLED=true
AUTH_USER=admin
AUTH_PASSWORD_HASH=$$argon2id$$...
AUTH_SECRET=replace-me
AUTH_SESSION_TTL_HOURS=720
AUTH_COOKIE_SECURE=
```

- `AUTH_ENABLED` defaults to `true`. `false` is the only way to run an open API.
- Set `AUTH_USER` and an Argon2id `AUTH_PASSWORD_HASH`. A missing or non-Argon2
  hash stops startup.
- Generate a hash: `npm --prefix backend run auth:hash -- "your-password"`. The
  script escapes `$` for Docker Compose; the backend accepts either form.
- `AUTH_SECRET` signs the `sm_session` cookie. Replace the example value with
  `openssl rand -base64 32`. In development, a missing secret is generated per
  boot.
- `AUTH_COOKIE_SECURE` defaults to `true` when `PUBLIC_BASE_URL` uses `https://`.

## Protected surface

- Every `/api/v1` route except `GET /api/v1/auth/session` and health requires a
  valid `sm_session` cookie.
- `/r/:id` report pages stay public.
- Swagger is served at `/docs`; its API calls are still guarded.

Rotating `AUTH_USER`, `AUTH_PASSWORD_HASH`, or `AUTH_SECRET` invalidates existing
sessions.
