# AGENTS.md - Followoo

Root-level entry point for any coding agent (Claude Code, OpenCode or otherwise) working in this repository. Read this file first, before touching any code. It is deliberately short: it orients you and points to the right `.claude/skills/*/SKILL.md` for the details, rather than duplicating them.

## What Followoo is

A privacy-first tool that analyzes a user's Instagram data export locally to show followers/following, mutuals, who doesn't follow you back, the follow-back rate, and lists such as blocked users and accounts you unfollowed. No backend processing of Instagram export content. Server-side data today: the public `/updates` changelog, (v3.0.0) user identity/entitlement/anonymous usage analytics for account-gated access (`backend/app/users`, `users`/`subscriptions`/`usage_events` tables), and (v3.1.0 Task 1) opt-in encrypted history key management (`backend/app/sync`, `sync_keys` table) - the backend only ever stores a passphrase-wrapped and a recovery-code-wrapped copy of a client-generated master key, never Instagram export/relationship data or the master key itself. The feature this unlocks (v3.1.0 Task 2) is built and live in production since 2026-11-11: encrypted history snapshots of multiple exports, stored only as client-encrypted ciphertext, plus a small client-encrypted label holding the export date so the list can order entries by it (`backend/app/snapshots`, `analysis_snapshots` table, `encrypted_meta`/`meta_iv`), reviewed and compared across snapshots in `src/features/history`. It is gated by the PostHog flag `followoo-encrypted-history-sync-enabled`, currently on in production (the in-code default stays `false`).

## Stack at a glance

- Frontend: React + Vite (TypeScript), Tailwind CSS 4, Storybook, Vitest
- Backend: Python FastAPI (`backend/`), Neon Postgres, Alembic migrations, psycopg_pool, slowapi rate limiting
- CI/CD: GitHub Actions (`.github/workflows/ci.yml`) - frontend lint/build/unit tests, backend lint/typecheck/pytest against a real Postgres service container, Chromatic
- Errors/observability: Sentry (frontend `@sentry/react`, backend `sentry_sdk`) with PII scrubbing
- Feature flags: PostHog (`posthog-js`, no React provider) via `useFeatureFlag` (`src/analytics/`) - default-first, no server-side bootstrapping (client-rendered SPA); `usePostHogIdentity` links Clerk sign-in to `posthog.identify()`/`reset()`
- Deploy: Vercel (frontend), GitHub App preview deployments per PR
- Environments: `main` = production; `preview` = shared staging (Vercel Preview deployment + dedicated Render service + dedicated Neon branch)

## Essential commands

    npm run dev                  # local frontend dev server
    npm run build                # typecheck + build + SEO prerender
    npm run lint / lint:fix      # Biome
    npx vitest run --project unit --project dom   # "dom" = React hooks via @testing-library/react + jsdom
    npm run storybook / build-storybook
    backend/.venv/bin/python -m uvicorn app.main:app --reload --port 8000
    backend/.venv/bin/python -m ruff check app
    backend/.venv/bin/python -m mypy app
    backend/.venv/bin/python -m pytest   # needs FOLLOWOO_DATABASE_URL pointed at a real (test) Postgres

## Non-negotiable rules (apply regardless of task)

1. Never send Instagram export content, usernames, follower/following lists, or relationship-analysis results to any third-party service (Sentry included) - see the `project-context` and `python-backend` skills for the exact scrubbing pattern already in place.
2. Never send user account PII (email) to analytics or error tracking beyond the Clerk user id already used for `posthog.identify()` - see `project-context`.
3. Never log, send to Sentry/analytics, or persist server-side a passphrase, recovery code, or master key in plaintext for the encrypted history sync feature (v3.1.0 Task 1) - the backend (`backend/app/sync`) and the service layer (`src/features/sync/services/syncService.ts`) must only ever handle already-wrapped (ciphertext) forms; a wrong passphrase/recovery code during local unwrap is expected UI validation, not an error to report (see `src/features/sync/crypto/wrapping.ts`'s `MasterKeyUnwrapError`).
4. Never imply official Instagram/Meta affiliation in product copy.
5. Commit messages: always English, Conventional Commits format - see the `git-commits` skill.
6. Before `git push`: always run the `pre-push-sync-knowledge` flow.
7. Public `/updates` entries: only for end-user-visible changes - see the `public-changelog` skill's decision rule before writing one.
8. Branching: never push directly to `main`. Every change goes through `preview` first (staging branch, with its own Vercel deployment and its own Render backend) - merging into `main` is a separate, explicit decision made after validation on `preview`.

## Architecture diagram

`docs/architecture.md` holds the system overview and the main state machines (encrypted history key, free-analysis gate, sync wizards) as Mermaid. It is the single place for these diagrams: when a change alters what it draws, update it in the same push (see `impact-assessment`). CI (`docs-mermaid`) checks it still parses.

## Skills index

This repo ships project-specific agent skills under `.claude/skills/`. Each one is auto-loaded by its own `description` frontmatter when a task matches it - this file does not replace that mechanism, it is the static map for when you need to find the right one deliberately, or when you're doing something broad enough to touch several:

| Skill | Use it for |
|---|---|
| `project-context` | Product behavior, privacy model, supported Instagram export formats, useful commands, current architectural direction |
| `project-scaffolding` | Where a new file/folder belongs, `src/` structure, routing, refactor rules |
| `python-backend` | FastAPI backend conventions, endpoint/repository/service structure, deployment notes |
| `git-commits` | Commit format, scopes, staging, Husky hook, verification before commit |
| `pre-push-sync-knowledge` | Mandatory check before `git push`: keep skills/docs in sync with what changed |
| `storybook-component-creation` | Adding/updating `src/stories/*.stories.tsx` |
| `public-changelog` | Deciding if a change belongs on the public `/updates` page, and how to write/publish it |
| `marketing-assets-automation` | README screenshots, `demo.gif`, `OG.png` and PWA screenshots: generated by a script + `preview` workflow that opens a review PR - don't regenerate them by hand |
| `impact-assessment` | Deciding if a change is "impactful" (schema/migration, public route or endpoint contract, security/privacy boundary, feature flag, redesign of 8+ shared UI files) and the doc sweep it requires - including the Notion/Claude Project surfaces every impactful push summary must list explicitly |
| `husky-pre-commit` | What the Husky pre-commit hook (`scripts/pre-commit-biome.sh`) does, why it exists, and why it is never skipped |
| `scripts-folder` | What each file in `scripts/` does and what runs it; the rule "a script acts, a skill guides" |

If a task spans more than one of these (e.g. a refactor that also needs a commit and a push), follow them in that natural order: scaffolding/backend/storybook skill for the change itself -> `git-commits` for the commit -> `pre-push-sync-knowledge` (which applies `impact-assessment`) before pushing -> `public-changelog` only if the change is user-facing.

## When a skill and this file disagree

The skill wins for its own domain - this file is intentionally shallow and skills are the source of truth for details. If you find a genuine contradiction, flag it instead of silently picking one.
