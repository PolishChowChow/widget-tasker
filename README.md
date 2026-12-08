# Widget Tasker

A to-do list: quick actions in a home-screen widget, everything else (themes, accessibility, accounts) in the app.

| Folder | Contents |
|---|---|
| [server/](server/) | API: NestJS 12 + TypeORM + MySQL 8.4 (Docker). Structure and how to add models: [server/PROJECT_STRUCTURE.md](server/PROJECT_STRUCTURE.md) |
| [mobile/](mobile/) | App: Expo 58 / React Native 0.88, Expo Router, TanStack Query, axios |

## Running

```bash
# API + MySQL
cd server
cp .env.example .env          # set passwords
docker compose up -d --build  # http://localhost:8685/api/v1, health: /api/health

# App
cd mobile
cp .env.example .env          # EXPO_PUBLIC_API_URL; Android emulator: http://10.0.2.2:8685/api
npm run web                   # http://localhost:8686 (allowed by the API's CORS)
npm run android               # development build (the widget needs native code, so Expo Go is not enough)
```

## Last list state on the device

Every change to the task list is saved on the device in `mobile/src/features/tasks/tasksCache.ts` through AsyncStorage (SQLite on Android, `localStorage` on the web).

- At start-up the saved list appears immediately, then the API refreshes it.
- While the list loads for the first time, caramel skeleton pieces with a sweeping glow stand in for it (still when "Reduce motion" is on).
- If the API cannot be reached (a network error, not a server error), the app shows the saved list with a note to connect to Tailscale. With nothing saved, it shows a full "No connection" screen with a Wi-Fi icon and a retry button.
- The widget reads and writes the same entry.
- Signing out removes it.

## Languages

Polish, English and Spanish (`mobile/src/i18n/`). The language is picked in the same menu popup as the theme, and in Settings. "System" follows the device language and falls back to English.

- Texts live in typed dictionaries (`pl.ts` is the reference; `en.ts` and `es.ts` must have the same keys, which TypeScript and a test check). Plurals and parameters are functions.
- Use `useT()` in components. Errors raised in the app carry a code (`AppError`) and are translated where they are shown.
- The widget uses the app's language, even when the app is closed.
- Messages that come from the server (e.g. validation) are shown as the server sends them.

## API versions

Endpoints live under `/api/v1` (`server/src/api-version.ts`), health checks stay at `/api/health` and `/api/ready`.
The app adds the version itself (`API_VERSION` in `mobile/src/api/client.ts`); `EXPO_PUBLIC_API_URL` stays `…/api`.
A new version only for breaking changes, served next to the old one until old APKs are gone.

## Email and password sign-in

The sign-in screen has an email + password form next to Google / Microsoft / GitHub: sign in, create an account
(8–128 characters, no composition rules, not the email itself), "Forgot your password?". With MFA on, it stops at the
code screen like the providers. In Settings → linked accounts the email account counts as a way in, so a provider can be
unlinked while the password stays.

- `mobile/src/features/auth/password/`: form, rules, the API contract, and a demo backend on the device (salted PBKDF2
  hashes, never the password; 5 wrong passwords lock the email for 10 minutes), used with `EXPO_PUBLIC_AUTH_MODE=mock`.
- The API implements it (`server/src/auth`, endpoints below); with `EXPO_PUBLIC_AUTH_MODE=oauth` the app uses them.
  Other ways to build it (an identity server, passwordless, Firebase) are described at the top of `passwordApi.ts`.

### Auth endpoints (`/api/v1/auth`)

| | | |
|---|---|---|
| `POST /password/sign-up` | `{ name?, email, password }` | 201 `{ token, user, linkedProviders, hasPassword }`; 409 email taken; 400 rules |
| `POST /password/sign-in` | `{ email, password }` | 200 same shape; 401 wrong email or password (one answer for both); 429 |
| `POST /sign-out` | `Authorization: Bearer <token>` | 204, the token stops working |
| `GET /me` | `Authorization: Bearer <token>` | 200 the session without the token; 401 |

- Passwords: scrypt (`PasswordHasher` from `@nestjs/authentication`); an unknown email costs the same time as a wrong password.
- Sessions: opaque tokens (`wts_…`, 256 random bits); the database keeps only their SHA-256. 60 days, extended while used.
- Limits (`@nestjs/throttler`): 30 tries per IP and 10 per account in 15 minutes, on sign-in and sign-up. Behind the reverse proxy the
  client address comes from `X-Forwarded-For` (`TRUST_PROXY`, default `loopback, uniquelocal`).
- Not yet: tasks per user (the list is still shared and public), MFA and provider sign-in on the server.

## Two-step verification (optional)

Each user can turn it on in Settings: add the account to an authenticator app (link on the phone, QR code for another device,
or the key by hand), confirm a code, keep the 10 recovery codes. After that, signing in asks for a code (or a recovery code)
before the session exists. Turning it off and new recovery codes need a code too.

- `mobile/src/features/auth/mfa/`: screens, the API contract, and a demo backend on the device with real TOTP codes (RFC 6238),
  used with `EXPO_PUBLIC_AUTH_MODE=mock`.
- The API has accounts but no MFA yet. The endpoints the app expects, and ways to build them (TOTP in the API, passkeys,
  e-mail/SMS codes, the provider's own MFA, an identity server, Tailscale) are described at the top of `mfaApi.ts`.
- `EXPO_PUBLIC_MFA`: unset = on with the demo sign-in, off with real OAuth; `true`/`false` forces it.

## Home-screen widget (Android)

`mobile/src/widget/`: a 4×3 widget (resizable) with the task list and progress.

- Tap a task in the widget to check or uncheck it. The change is saved through the API without opening the app. With no network it shows the cached list and marks it offline.
- ↻ refreshes the list. **+** opens a small quick-add screen (`mobile://add`). Android widgets cannot contain a text field, so typing has to happen in the app.
- To add it: Settings → **Dodaj widget**, or long-press the home screen → Widgets → Widget Tasker.
- The widget refreshes itself whenever the list, theme or language changes in the app, and every 30 minutes otherwise.

Logic (`widgetState.ts`) is plain TypeScript with injected dependencies and is covered by Jest. `TasksWidget.tsx` only draws.

## Deployment

GitHub Actions builds Docker images (GHCR), tests them and deploys over SSH with automatic rollback.
See [deploy/README.md](deploy/README.md) for one-time server setup and the secrets/variables to set in GitHub.

- `.github/workflows/backend.yml`: API (tests on MySQL → image → smoke test → deploy)
- `.github/workflows/web.yml`: web app (Expo web export served by nginx, port 8686)

## Tests

```bash
cd server && npm test && npm run test:e2e   # unit + e2e (in-memory SQLite, no Docker)
cd mobile && npx jest && npx tsc --noEmit && npx expo lint
```

## Mobile app structure

```
mobile/src/
  app/                 routes (Expo Router): _layout (auth / no-auth split via Stack.Protected), login, index, settings
  config/env.ts        the only place that reads EXPO_PUBLIC_*  (Jest mock: config/__mocks__/env.ts)
  api/client.ts        axios + Bearer token
  theme/               60/30/10 palettes: cream/chocolate/caramel (light, dark, high contrast), ThemeProvider, makeStyles
  components/          shared UI: AppText, Button, Checkbox, TextField, Sheet (modal), ConfirmDialog, Chocolate (background,
                       drizzle, grooves), Flow (cards and bands with wavy edges; geometry in flowGeometry.ts), …
  i18n/                pl / en / es dictionaries, language resolution, I18nProvider (useT)
  features/auth/       OAuth (Google, Microsoft, GitHub), password/ (email + password), session, account linking,
                       mfa/ (two-step verification)
  features/tasks/      tasks screen, edit modal, menu modal, API + TanStack Query hooks
  features/settings/   settings: theme, language, accessibility, linked accounts, widget, password recovery (UI only)
  features/quick-add/  quick-add screen opened by the widget's +
  widget/              Android home-screen widget (react-native-android-widget)
```
