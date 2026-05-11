# NIST AI RMF Advisor

Web app that helps organizations assess and improve their AI governance posture using the NIST AI Risk Management Framework (Govern, Map, Measure, Manage). Users describe their AI situation in plain language; Claude analyzes it against NIST AI RMF and returns scored maturity, a radar chart of current vs. target state, and prioritized recommendations.

UI shell: public landing page → login → sidebar layout (Dashboard, Assessments, New Assessment, AI Advisor, Users for admins). Bright-blue brand mark, dashboard with stat cards (total / average score / trend), an aggregate RMF radar, and a recent assessments list.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — API server (port via PORT env)
- `pnpm --filter @workspace/ai-governance run dev` — frontend (port via PORT env)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL`, `SESSION_SECRET`, `AI_INTEGRATIONS_ANTHROPIC_BASE_URL`, `AI_INTEGRATIONS_ANTHROPIC_API_KEY`

## Default admin

A default admin is seeded on first server startup:
- Email: `admin@example.com`
- Password: `admin123`

Change this immediately via the Admin → Users page after first login.

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5 with `express-session` + `connect-pg-simple` (cookie sessions backed by Postgres)
- Auth: local accounts with `bcryptjs` password hashes; admin-managed (no self-signup)
- DB: PostgreSQL + Drizzle ORM
- AI: Anthropic via Replit AI Integrations proxy (model `claude-sonnet-4-6`)
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Frontend: React + Vite + wouter + shadcn/ui + recharts (radar chart)
- Build: esbuild (CJS bundle)

## Where things live

- API contract: `lib/api-spec/openapi.yaml` (single source of truth)
- DB schema: `lib/db/src/schema/{users,assessments,conversations,messages}.ts`
- API server routes: `artifacts/api-server/src/routes/{auth,users,assessments,health}.ts`
- Auth middleware: `artifacts/api-server/src/middlewares/auth.ts`
- Session config: `artifacts/api-server/src/lib/session.ts`
- Default admin seed: `artifacts/api-server/src/lib/seed.ts`
- NIST system prompt for Claude: `artifacts/api-server/src/lib/nist-prompt.ts`
- Frontend: `artifacts/ai-governance/src/{App.tsx, main.tsx, components/{layout,brand-mark}.tsx, pages/{landing,login,dashboard,new-assessment,assessments-list,assessment,admin}.tsx}`

## Architecture decisions

- Local username/password auth (not Clerk/Replit Auth) because the product requires admin-managed accounts and admin-initiated password resets — flows that hosted SSO providers don't natively support.
- Sessions stored in Postgres via `connect-pg-simple` (auto-creates `user_sessions` table); cookie is HttpOnly, SameSite=Lax, Secure in production.
- `connect-pg-simple`, `express-session`, and `bcryptjs` are externalized in the esbuild config (`artifacts/api-server/build.mjs`) because `connect-pg-simple` reads a sibling `table.sql` file at runtime that the bundler can't trace.
- Frontend patches `window.fetch` in `main.tsx` to add `credentials: 'include'` for `/api/*` requests so generated Orval hooks send the session cookie.
- Assessment scoring is generated in a single Claude call; the server validates and clamps the model's JSON output (function names, score ranges, priority enum) before persisting to `assessments` (jsonb columns for `scores` and `recommendations`).

## Product

- Login (admin or user account).
- Dashboard: submit a free-form description of your AI situation; receive a NIST AI RMF assessment in ~10–30s.
- Assessment detail: executive summary, overall maturity badge, radar chart (current vs target across Govern/Map/Measure/Manage), and prioritized recommendations referencing NIST subcategories.
- Admin → Users: create / edit / reset password / delete user and admin accounts.

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- After editing `lib/api-spec/openapi.yaml`, always run `pnpm --filter @workspace/api-spec run codegen` (it also typechecks libs).
- Body schema names in OpenAPI must be entity-shaped (e.g. `LoginInput`), not `<Operation>Body`, or codegen typecheck collides.
- Don't bundle `connect-pg-simple` — keep it in `external` in `build.mjs`.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.
- See `.local/skills/ai-integrations-anthropic/SKILL.md` for Anthropic integration patterns.
