# Ultrivly web app

The agent app for Ultrivly: Next.js 16 (App Router) with TypeScript and Tailwind CSS 4. It talks to the backend only through the documented API.

## How it reaches the API

The browser only ever calls this app's own origin. `next.config.ts` forwards `/api/*` to the backend (`ULTRIVLY_API_URL`, default `http://127.0.0.1:8080`). Because of this, the session cookie stays first-party and the backend's same-origin CSRF check passes. Set the backend's `ULTRIVLY_PUBLIC_URL` to this app's URL.

## Development

1. Start Postgres from `../backend`: `docker compose up -d`.
2. Run the backend with these settings (plus `ultrivly migrate` once):

   ```sh
   export DATABASE_URL=postgres://ultrivly:ultrivly@localhost:55432/ultrivly
   export ULTRIVLY_SECRET_KEY=$(ultrivly secret-key)   # generate once and keep it
   export ULTRIVLY_PUBLIC_URL=http://localhost:3000
   export ULTRIVLY_STORAGE_URL=memory://
   export ULTRIVLY_MAIL_URL=log://                       # verification links print in the worker log
   export ULTRIVLY_BIND=127.0.0.1:8080
   ultrivly serve      # and, in another shell, ultrivly worker
   ```

3. `npm install`, then `npm run dev`, then open http://localhost:3000.

## Scripts

| Script | Does |
|---|---|
| `npm run dev` | Dev server on port 3000 |
| `npm run build` | Production build |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | ESLint |
| `npm run gen:api` | Regenerates `src/lib/api/schema.d.ts` from `../backend/src/http/openapi.json`. Run it after API changes. |

## What's in it

| Area | Routes |
|---|---|
| Sign-in and accounts | `/sign-in` (password, two-step code or passkey, Google, SSO by organization ID), `/sign-in/mfa`, `/sign-up`, `/verify-email`, `/forgot-password`, `/reset-password`, `/accept-invitation`, `/orgs/new` |
| Your account | `/settings` (profile, resend verification), `/settings/security` (password, authenticator app, recovery codes, passkeys, sessions, linked Google account) |
| Agent app | `/orgs/[orgId]/cases` (views, search, filters, save view), `cases/new`, `cases/[caseId]` (reply, internal notes, attachments, AI draft and summary, fields, links, activity, delete and restore), `contacts`, `knowledge` (articles, categories, publishing), `reports`, `views/[viewId]`, `queues/[queueId]` |
| Organization settings | `/orgs/[orgId]/settings/…`: general, workspaces, members and invitations, roles, teams, departments, statuses and priorities, custom fields, SLA policies, queues, channels, email domains, workflows, webhooks, plugins, AI assist, SSO, API keys, audit log, data exports, background jobs |
| For customers | `/portal` (requester portal), `/help/[orgSlug]` (public help center), `public/ultrivly-chat.js` (embeddable chat widget; the channel settings show the snippet), `/chat/[channelId]` (widget test page) |
| Legal | `/legal` (index), `/legal/terms`, `/legal/privacy`, `/legal/ai` (AI Use Policy), `/legal/acceptable-use`, `/legal/subprocessors` (list in `src/lib/legal.ts`), `/legal/cookies`. Company name, contacts and governing law live in `src/lib/legal.ts`. |

Organizations that require two-step verification or SSO get a prompt inside the app shell when the API answers `mfa_required` or `sso_required`.

Set `NEXT_PUBLIC_GOOGLE_SIGN_IN=true` when the backend has Google sign-in configured, to show the Google buttons.

## Known backend limits the app works around

- Response bodies are mostly untyped in the OpenAPI document; `src/lib/api/types.ts` mirrors the Rust structs by hand.
- The case list returns only the requester's contact ID, so the list fetches each distinct contact separately.
- `GET …/jobs` rejects `?limit=` (its flattened query struct can't parse numbers), so the jobs page uses the server's default page size.
- Chat polling requires an `Origin` header, which browsers omit on same-origin GETs. Real embeds are cross-origin and work; the `/chat/[channelId]` test page uses the other loopback name in local development so it does too.

## Layout

- `src/lib/api/client.ts`: `http.get/post/patch/put/delete/upload`, which throw `ApiError` for error responses and add an `Idempotency-Key` to organization POSTs.
- `src/lib/api/types.ts`: response shapes.
- `src/lib/api/hooks.ts`: `useApi` (GET and pick one key from the envelope), `usePaged` (cursor pagination), and shared lookups.
- `src/lib/org-context.tsx`: the current organization, the signed-in user, and `can(permission)`. Permissions are known only when the user can list roles; otherwise the API decides and pages show a "no permission" message on 403.
- `src/lib/webauthn.ts`: passkey ceremonies.
- `src/components/ui.tsx`, `feedback.tsx`: form controls, dialogs, toasts, confirmations.
- `src/lib/use-media-query.ts`: breakpoints for behaviour CSS can’t express. Below `lg` the sidebar becomes a drawer and the case properties become a tab; below `sm` `<Table>` rows stack into blocks (`.stack-table` in `globals.css`).
- `src/proxy.ts`: sends visitors without a session cookie to `/sign-in`. This is only an early redirect; the backend checks every request.
