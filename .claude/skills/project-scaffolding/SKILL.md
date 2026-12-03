---
name: project-scaffolding
description: Defines Followoo React + Vite project structure, scaffolding rules, and architectural boundaries. Use when creating pages, features, components, hooks, services, or refactors.
---

# Project Scaffolding - Followoo

## Purpose

This skill defines the structural rules for Followoo, a single React + Vite application.

Use it when:

- creating or moving pages;
- creating or moving feature code;
- creating shared UI components;
- creating hooks, services, parsers, utilities, schemas, or types;
- refactoring folder structure;
- deciding whether code belongs in app-level, feature-level, domain-level, or shared-level folders.

The goal is to reduce accumulated structural complexity while keeping refactors incremental and safe.

## Core Architecture

Followoo is a single-application repository, not a monorepo.

Current project shape:

```txt
followoo/
├── .claude/
│   └── skills/
├── .storybook/
├── backend/
├── docs/
├── public/
├── scripts/
├── src/
├── package.json
├── tsconfig.json
├── vite.config.ts
└── biome.json
```

Responsibility boundaries:

```txt
src/        -> browser application source
backend/    -> Python FastAPI backend for public server-side API endpoints
public/     -> static public assets
docs/       -> documentation and images
scripts/    -> local automation
.claude/    -> agent skills and Claude Code project configuration
```

## `src` Structure

This is the actual current `src` shape (services/providers/hooks/schemas/utils were moved out of `src/components/*` in 2026-07 - see the "refactor(project): align source architecture" commit). Place new code directly in it; do not reintroduce a `src/components/services`-style catch-all:

```txt
src/
├── app/
├── analytics/
├── animations/
├── components/
│   └── ui/
├── data/
├── errors/
├── features/
├── hooks/
├── lib/
├── pages/
├── providers/
├── pwa/
├── schemas/
├── services/
├── types/
└── main.tsx
```

Folder responsibilities:

```txt
app/          -> app composition helpers, route config, app-level layout helpers
analytics/    -> analytics initialization, event names, analytics service wrappers
animations/   -> GSAP setup, animation tokens, reusable animation hooks/presets
components/ui -> reusable presentational UI primitives and app-level UI pieces
data/         -> static data, update content, external data shape docs
errors/       -> app error model, error mapping, error boundaries helpers
features/     -> domain/product features grouped by capability
hooks/        -> shared React hooks not owned by one feature
lib/          -> small technical utilities independent of React UI and domain features
pages/        -> route-level page components
providers/    -> React context providers
pwa/          -> service worker registration and PWA config
schemas/      -> shared Zod schemas
services/     -> shared application/domain services
types/        -> shared TypeScript types and declarations
```

Do not create broad synonym folders such as:

```txt
common/
helpers/
modules/
screens/
shared/
views/
```

Use the existing target folders instead.

## Incremental Migration Rule

Do not perform large folder migrations as a side effect of a small feature. If a future refactor needs to move a coherent area of code again (e.g. reorganizing a feature, or extracting shared code out of a feature into `src/services`, `src/hooks`, `src/schemas`, `src/providers`, or `src/lib`), follow this rule:

```txt
Small feature or bug fix -> follow nearby existing structure.
Focused refactor -> move one coherent responsibility at a time.
New isolated capability -> place it directly in the target structure.
```

When moving files, update imports and run the relevant checks.

## Pages And Routing

Routing is composed through `src/AppRouteTree.tsx` with React Router and mounted from `src/main.tsx`.

`src/AppRoutes.tsx` is the client route wrapper and may lazy-load pages for bundle splitting. `src/AppRoutesPrerender.tsx` is the prerender route wrapper and should keep static page imports so `renderToString` can produce full SEO HTML. Keep route additions in `src/AppRouteTree.tsx` unless a route is intentionally browser-only or prerender-only.

Current route page components live in:

```txt
src/pages/
```

Page rules:

- Pages compose feature components, shared UI, providers, and SEO.
- Pages should stay thin and avoid complex parsing, filtering, or business logic.
- Pages should not own large workflow orchestration such as ZIP validation, parsing, analysis, filtering, sorting, pagination, empty-state copy maps, analytics side effects, or feature-specific animation timelines.
- Move complex stateful/domain logic into feature hooks or services.
- If a page grows beyond route composition and simple local UI state, extract a feature component such as `ResultsExperience` or feature hooks such as `useInstagramAnalysisFlow`.
- Page components should be named by route intent, such as `ResultPage`, `GetStarted`, or `PrivacyPolicy`.
- Keep route path changes explicit; do not rename public URLs during structural refactors unless requested.

Example target page:

```tsx
import { ResultsExperience } from "@/features/results/components/ResultsExperience";

export function ResultPage() {
  return <ResultsExperience />;
}
```

## Features

Feature code should live under:

```txt
src/features/<feature>/
```

Recommended shape:

```txt
features/<feature>/
├── components/
├── hooks/
├── services/
├── schemas/
├── types/
├── utils/
├── constants/
└── index.ts
```

Only create folders that are needed. Do not create empty folders.

Likely Followoo feature boundaries:

```txt
features/instagram-export  -> ZIP parsing, export file recognition, parser orchestration
features/results           -> relationship result UI, tabs, filters, sorting, pagination
features/relationship      -> relationship analysis, follow-back rate, relationship facts
features/landing           -> homepage sections and landing-only behavior
features/upload            -> upload flow UI and hooks when it grows beyond a thin page
features/instructions      -> instruction page sections and instruction-step data
features/support           -> support form, schema, service integration
features/updates           -> changelog/update display
features/legal             -> shared legal page layout (LegalDocument: summary, sticky table of contents, numbered sections)
features/pwa-install       -> install prompt UX if it grows beyond app-level behavior
```

Use these as guidance, not as mandatory folders. Prefer one focused feature over many tiny artificial features.

## UI Components

Shared reusable UI belongs in:

```txt
src/components/ui/
```

UI component rules:

- Components in `components/ui` must be reusable and mostly presentational.
- They may know visual design language, accessibility behavior, and interaction patterns.
- They should not own Instagram export parsing or relationship analysis logic.
- They should not encode product-specific concepts such as the follow-back rate, relationship facts, Instagram network tabs, or landing-page content unless deliberately treated as reusable app-level UI.
- If a component is only meaningful for one feature, keep it inside that feature.
- Keep Storybook stories close to existing project convention in `src/stories` unless a Storybook refactor is explicitly requested.

Correct shared UI examples:

```txt
Button
Input
Checkbox
Card
Callout
Paginator
SortSelect
Toast
ZipDropzone
```

Feature-specific examples that should not be added directly to `components/ui` unless intentionally shared:

```txt
InstagramExportAnalyzer
ResultsDashboard
RelationshipTabsController
ResultsHero
NetworkComposition
ImproveActions
UserListItem
EngagementPatternChart
HeroSection
FeatureSection
PrivacySection
Questions
SupportForm
UpdateTimeline
```

## Services

Shared services should live in:

```txt
src/services/
```

Feature-owned services should live in:

```txt
src/features/<feature>/services/
```

Service rules:

- Keep services free from React rendering concerns.
- Prefer pure functions for analysis and normalization.
- Keep browser-only APIs explicit when used, such as `File`, `localStorage`, or `window`.
- Do not send private Instagram data to network services.
- Do not place domain services under `src/components`; use `src/features/<feature>/services` or `src/services`.
- Rename files with spelling mistakes when moving them, such as `instagramAnalisysService.ts` to `instagramAnalysisService.ts`.

## Parsers And Instagram Export Logic

Instagram parsing is domain logic, not UI logic.

Target placement:

```txt
src/features/instagram-export/parsers/
src/features/instagram-export/services/
src/features/instagram-export/utils/
```

Rules:

- Keep ZIP extraction separate from JSON shape parsing.
- Keep path detection helpers separate from relationship analysis.
- Keep parsing/export code out of `src/components`.
- Preserve support for all currently parsed export files unless the user requests otherwise.
- Fail with app-level errors instead of raw thrown strings.
- Ignore unsupported JSON files safely.
- Do not log file contents or parsed private data.

## Relationship Analysis Logic

Relationship analysis should be pure and testable.

Target placement:

```txt
src/features/relationship/services/
```

Rules:

- Normalize usernames before comparison.
- Deduplicate by normalized username.
- Keep the semantics of mutual, followers-only, unfollowers (= don't follow you back), recent unfollowers (= accounts the user unfollowed), blocked, restricted, close friends, and hidden stories stable. Analysis field names are legacy but stay: encrypted history snapshots store them.
- Keep follow-back rate, relationship facts, and follower snapshot diff logic under `src/features/relationship/services` unless it becomes clearly owned by a narrower results feature.
- Keep sorting/filtering/pagination separate from core relationship computation.
- Avoid coupling analysis services to React components.

## Hooks

Shared hooks belong in:

```txt
src/hooks/
```

Feature-specific hooks belong in:

```txt
src/features/<feature>/hooks/
```

Rules:

- Hooks may use React state/effects and browser APIs.
- Hooks should not hide large domain algorithms that could be pure services.
- Keep animation hooks in `src/animations` when they are specifically GSAP/animation-oriented.

## Utilities And Lib

Use `src/lib` for small technical utilities that are not tied to a specific domain feature.

Use feature `utils/` folders for utilities that only make sense inside that feature.

Avoid dumping unrelated functions into a global `utils` folder.

## Types And Schemas

Shared types belong in:

```txt
src/types/
```

Feature-specific types belong in:

```txt
src/features/<feature>/types/
```

Shared schemas belong in:

```txt
src/schemas/
```

Feature-specific schemas belong in:

```txt
src/features/<feature>/schemas/
```

Rules:

- Keep Instagram export/domain types stable and reusable.
- Do not place component prop types in global `src/types` unless they are shared across unrelated areas.
- Prefer explicit exported types for service inputs and outputs.

## Providers

React providers should live in:

```txt
src/providers/
```

Provider rules:

- Providers should manage cross-cutting React context only.
- Do not place general domain services in providers.
- Keep provider composition visible near `src/main.tsx` or an app-level composition file.

## Backend Folder

The `backend/` directory is for the Python FastAPI backend.

Rules:

- Keep backend code under `backend/app` using feature routers, services, repositories, and schemas.
- Do not import browser UI code from `backend/`.
- Do not import backend-only code into `src/` browser bundles.
- Keep endpoint code focused and validate inputs explicitly.
- Never accept uploaded Instagram ZIP contents in backend endpoints unless the user explicitly changes the privacy model.
- Use the `python-backend` skill for detailed FastAPI, database, CORS, and verification rules.

## Imports

Use the configured alias for source imports:

```ts
import { Button } from "@/components/ui/Button";
```

Rules:

- Prefer `@/` for cross-folder imports inside `src`.
- Relative imports are fine within the same folder or nearby files.
- Avoid explicit `.tsx` or `.ts` extensions in source imports unless required by the runtime target.
- Avoid deep imports across feature internals. Export intentional feature APIs from `index.ts` when useful.
- Do not create barrel files by default; add them only when they reduce import noise for stable public surfaces.

## Styling

Followoo uses Tailwind CSS 4.

Rules:

- Preserve the existing visual language unless the user asks for redesign.
- Keep responsive behavior explicit for desktop and mobile.
- Use existing design tokens/classes where present in `src/index.css`.
- Colors come only from the semantic tokens in `src/index.css` (`surface-0/1/2`, `line-subtle/strong`, `fg`/`fg-muted`/`fg-faint`, `brand`/`brand-hover`/`brand-fg`/`on-brand`, `success`/`warning`/`danger`/`danger-fill`, `data-1…5`, `radius-control`/`radius-card`, `shadow-elev-1`/`shadow-elev-2`/`shadow-ring`); the legacy layer (`primary`, `accent`, `bg`, `foreground`) was removed in October 2026, so classes like `text-foreground` or `bg-accent` no longer exist. `Icon`'s `color` is `fg` (default) or `current`. `src/stories/DesignTokens.stories.tsx` shows the tokens.
- Light and dark: every color, shadow and focus ring token points at a `--theme-*` variable with a dark value (`:root`) and a warm light value (`:root[data-theme="light"]`) in `src/index.css`. Change a color in both blocks, never in a component. `ThemeProvider` (`src/providers`) resolves System/Light/Dark (stored in `localStorage` as `followoo-theme`, System follows the OS live) into `<html data-theme>` and the `theme-color` meta; the inline script in `index.html` applies the same rule before first paint, so keep the two in sync. The navbar `ThemeMenu` (desktop) and `ThemeSwitch` (phone menu) set it. Clerk's components (sign-in, sign-up, account menu) are styled the same way: the `--clerk-*` variables in `src/index.css` point at the theme tokens, so they follow light and dark with no JavaScript; `src/providers/clerkAppearance.ts` only sets what has no variable (text links in `brand-fg`). Don't pass Clerk a translucent border color (`--clerk-color-border`): it fades it further and borders vanish, so it derives them from `--clerk-color-neutral`. Status and data colors are darker in light so they stay readable on white.
- Color is reserved for meaning: hierarchy comes from surfaces and lines; status colors always come with an icon or word; `fg-faint` and `data-5` are never used for essential text.
- Never build Tailwind class names at runtime (`bg-${color}`): map props to full, static class strings so Tailwind can see them.
- Actions: `Button` takes a role, never colors: `variant` (`primary` | `secondary` | `ghost` | `danger`), `size` (`sm` | `md` | `lg`), `loading`. Keep a single `primary` per view. Icon-only actions use `FabIcon`, which requires an `aria-label` and shares Button's variants via `buttonClasses`. Every interactive control shows `focus-visible:shadow-ring`.
- Messages: `Callout` and `Toast` share `feedbackVariants` (`info` | `success` | `warning` | `danger`); surfaces stay neutral and the variant lives in the icon. Only an inline `Callout variant="danger"` is tinted, for errors that block the user, placed next to their cause. Toasts (`toastService.info/success/warning/danger`) are always neutral and only for transient outcomes; a blocking error is never only a toast.
- Form fields: wrap every `Input` in `Field` (`label`, `htmlFor`, optional `hint`/`error`/`meta`); it renders the label, wires `aria-describedby`/`aria-invalid` and shows errors with an icon. Don't hand-write `<label>` + red `<p>` pairs.
- Small labels (versions, statuses, relationship facts) use `Badge` (`tone`: `neutral` | `brand` | `success` | `warning` | `danger`, optional `dotClass`/`icon`); `BadgeVersion` is a thin wrapper over it. `Separator` is one hairline with no margin: spacing comes from the parent.
- Charts: wrap them in `ChartCard` (and `ChartStats` for stat blocks) from `src/components/ui/charts/ChartCard.tsx`; take Recharts and inline-SVG colors only from `chartTheme.ts`, whose values are `var(--color-…)` strings, so charts follow the theme (browsers resolve var() in SVG attributes); code that interpolates a color itself (GSAP) reads the live value with `readThemeColor`. Series use the data palette in order; highlight only the data point that matters.
- Relationship groups: the labels and colors of Mutual, Don't follow you back and You don't follow back (data-1/3/2, in that reading order) come only from `RELATIONSHIP_GROUPS` in `src/features/relationship/constants/relationshipGroups.ts`, shared by the results tabs, the "Your network" bars and the analysis loading screen. Never write these labels or colors by hand in a screen.
- Results page (`src/features/results`): reading order is answer → composition → how to improve → lists. `ResultsHero` tints its glow and ring by follow-back level (success ≥ 70%, warning ≥ 40%, danger below), always with the level written in a badge. Per-list copy (`description`, `action` "What you can do", `dateLabel` for the row dates) lives in `resultTabContent.ts`; the open list is mirrored in the URL hash (`resultListLinks.ts`). Rows show facts from other lists (`relationshipFactsService`), never personas or guesses about behavior. Numbers count up, the ring and bars fill (`useResultsPageAnimation`, `data-count`/`data-ring`/`data-bar`); the DOM holds the final values, so reduced motion shows them at once.
- CSS layers in `src/index.css`: element defaults (`html`, `body`, `h1`–`h5`) are in `@layer base` and the text styles (`p1-r`, `l2-b`, …) in `@layer components`, so Tailwind utilities always refine them — never use the important modifier (`!`) to beat them. 
- Page width: `Container size="prose"` (768px, default) for single-column reading, `size="app"` (1120px) for dashboards, charts and pages with a side column (support, legal, updates), whose text column stays at about 680px. Content pages open with `PageHeader` (`kicker`, `title`, optional `description`/`meta`/`actions`, `flush`, `compact` for task pages that must fit one screen, `wide` when the content below is full width), which carries the `data-page-animate` hooks; legal pages render through `LegalDocument` with sections as data, so the legal text stays verbatim. Every page ends with `SiteFooter` (`src/components/ui`), placed after the page's last `Container` inside its `min-h-svh` column; the home keeps its own footer section plus the big wordmark. `NavBar`, `SiteFooter` and the home footer sit inside `Container size="app"`, so the logo, the first heading and the footer share one left edge on every page. Section kickers are text only (`text-brand-fg text-[13px] font-medium`), with no icon box. `DropdownCard` has no max width of its own: the parent decides it. The logo is Followoo's own (it replaced a free stock icon): its shape lives once in `src/components/ui/logoShape.ts` (`LOGO_BODY`, `LOGO_EYES`, `LOGO_MOUTH`, 120-unit frame). `public/favicon.svg` is that shape with the face cut out, in the fixed brand color `#6366F1` for both themes; NavBar, footer, README and the OG template use the file; `Mascot` draws the shape from `logoShape.ts`. If the shape changes, update both and regenerate the four `public/icons` PNGs (dark background, same file names). The mascot (`Mascot`, `src/components/ui`) is that logo with a face: eight poses (`happy` default and home, `think` loading, `cheer`/`curious` results by follow-back level, `search` empty search, `party` empty-for-a-good-reason lists, `sleep` nothing to show, `oops` errors and 404), fixed brand colors in both themes, always decorative (`aria-hidden`, the text next to it carries the meaning). It moves only by floating and blinking: no waving arm, which read as a stuck-on piece (the hero dropped it); `oops` has no arm either. It is never sad, so a low score never reads as mockery; at most one mascot per screen, never on top of data. `Orbits` (three rings in the group colors, each turning at its own speed) is the brand motif: behind the home preview (in their own layer on the hero's grid, faded out by two `surface-0` bands before the navbar and the section's bottom edge, so no ring is cut by a hard line) and around the results rate ring, from `lg` only; phones get no orbits behind content. Their animations are CSS in `src/index.css` and stop with reduced motion. Toasts mount with `ScreenMount position="toast"`: bottom and full width on phones (clear of the header), top-right from `sm`.
- Dialogs use `Modal` (`src/components/ui/Modal.tsx`): it renders through a portal on `document.body`, so a sticky header with `backdrop-filter` or a GSAP transform can't become the containing block of its `position: fixed` and push it off screen. Centered from `sm`, bottom sheet on phones; Esc/scrim/close button play its exit (dialog scale-in, sheet slide-up) before calling `onClose` (unless `closeDisabled`), focus is trapped and restored. Buttons inside a dialog (Cancel, Done, a successful submit) close it through `closeRef`, which plays the same exit; unmounting the modal from outside skips it. Never hand-roll `fixed inset-0` overlays inside other components.
- Shared UI components should expose `className` when composition needs it.
- Do not introduce a second styling system without explicit approval.

## Animations

Animation code belongs in `src/animations` or feature-local animation hooks when tightly scoped.

Rules:

- Import GSAP through `@/animations/gsap`; do not import directly from `gsap` in application code unless creating the GSAP setup module itself.
- Followoo motion: use only the shared durations and curves. GSAP takes `motion` from `src/animations/tokens.ts`; CSS uses `duration-150` (fast: hover, color, press), `duration-200` (base: menus, tabs, toggles), `duration-300` (slow: modals, sheets, accordions) or `duration-500` (entrance: page blocks, count-ups), with `ease-motion-out` to enter and `ease-motion-in` to leave. Exits take ~70% of the entrance. Never invent other timings.
- Reduced motion is global: an unlayered rule in `src/index.css` collapses CSS transitions, and `src/animations/gsap.ts` speeds the GSAP timeline up so every tween lands at once. Endless loops (`repeat: -1`) must still check `prefers-reduced-motion` and not start.
- Standard component motion lives in the shared components, not in callers: `buttonClasses` presses to 96%; every menu uses `useDropdownMenuAnimation(ref, isOpen, origin)`; segmented tabs use `TabIndicator` with `TabButton withIndicator` so the active background slides; `Modal` animates its own enter and exit and calls `onClose` after the exit. Anything that opens or closes in place (FAQ answers, the "changed username" tag, "Your own changes", "Show N more", a deleted History row, the selection checkboxes) uses `Collapse` (`src/components/ui/Collapse.tsx`, `axis="x"` for a column), with its chevron rotating in `duration-300 ease-motion-out`; a block that arrives or leaves after the page loaded (the since-last card, `ComparisonNote`, the History save banner) uses `Collapse motion="entrance" unmountOnClose`, with its gap from the block above as padding inside the fold; a block that replaces a placeholder or a whole page state uses the `animate-enter` class (`animate-fade-in` for a small swap like a header label). Content that appears or disappears while the user looks at the page never pops in or out with a bare `{condition && …}`. The `Foundations/Motion` story shows all of them.
- Keep `src/animations` for GSAP setup, tokens and reusable animation hooks.
- Move page/feature-specific timelines to feature-local animation hooks, such as `src/features/landing/animations/useLandingPageAnimations.ts` or `src/features/results/animations/useResultPageAnimations.ts`.
- Keep animation selectors and refs understandable.
- Respect cleanup to avoid duplicated animations after route changes or remounts.
- Do not mix domain logic into animation hooks.
- Prefer hooks over inline page/component timelines when animation logic is more than a small one-off interaction.

## PWA

PWA code belongs in:

```txt
src/pwa/
```

Rules:

- Keep service worker registration and manifest injection owned by `vite-plugin-pwa`; do not add manual `public/sw.js` registration or a separate manual `/manifest.json` link.
- Keep app install prompt behavior in `features/pwa-install` and use the global toast system for install/update prompts.
- Keep service worker update prompt behavior in `src/pwa` unless it grows into a broader feature.
- Do not cache private uploaded Instagram data.

## Static Prerendering

Public SEO routes are prerendered after the client build using:

```txt
src/entry-prerender.tsx
scripts/prerender-static.mjs
```

Rules:

- Keep prerendered routes public and non-session-specific.
- Do not prerender `/results`, because it depends on in-memory browser navigation state and private analysis data.
- Do not use lazy route components in `src/AppRoutesPrerender.tsx`; `renderToString` cannot wait for them and may output only fallback markup.
- Avoid module-level DOM or animation side effects in code imported by prerendered routes.
- When adding a new public SEO route, update the shared route tree, sitemap config, and prerender route list together.
- Unknown paths: the route tree ends with `path="*"` -> `NotFound` (`src/pages/NotFound.tsx`, `noIndex`), never a redirect to `/`. The prerender list includes `/404`, written to `dist/404.html`; Vercel serves that file with a real 404 status for every path that matches no static file or rewrite, so a new client-only route also needs a `vercel.json` rewrite (like `/results` and `/history`) or it will 404 on reload.

## Errors

Error modeling belongs in:

```txt
src/errors/
```

Rules:

- Use `AppError` and `ERROR_CODES` for user-facing operational errors.
- Keep raw low-level errors out of UI copy.
- Avoid including private data in error details.
- Route/page error UI should stay in page, app, or feature UI layers.

## Storybook

Current stories live in:

```txt
src/stories/
```

Rules:

- Add or update stories for reusable UI components when behavior or visual variants change.
- Keep stories focused on component states and accessibility-relevant variants.
- Do not move all stories during unrelated refactors.

## Testing And Verification

Use the narrowest relevant verification after edits.

Common commands:

```txt
npm run lint
npm run build
npm run storybook
npm run build-storybook
```

For structural refactors, at minimum run:

```txt
npm run lint
npm run build
```

If a change touches Storybook stories or shared UI behavior, also run Storybook-related checks when feasible.

## Refactor Rules

- Prefer small, coherent moves over broad rewrites.
- Preserve behavior unless behavior change is the explicit goal.
- Move one responsibility at a time.
- Update imports immediately after moving files.
- Do not add compatibility wrappers unless there is a concrete external consumer or staged migration need.
- Do not introduce backend processing for Instagram data as part of frontend cleanup.
- Avoid creating new abstractions until at least two real call sites need them.

## File Placement Decision Tree

When creating a file, decide in this order:

1. Is it a route-level page? Use `src/pages` or nearby existing page location if doing a minimal change.
2. Is it specific to one product capability? Use `src/features/<feature>`.
3. Is it reusable visual UI? Use `src/components/ui`.
4. Is it shared React behavior? Use `src/hooks`.
5. Is it pure/shared domain or application logic? Use `src/services`, `src/types`, `src/schemas`, or `src/lib` based on responsibility.
6. Is it analytics, animation, error, PWA, or data infrastructure? Use the existing dedicated top-level folder.
7. Is it a server-side API feature? Use `backend/app/<feature>/` and the `python-backend` skill.

If none fits, ask whether a new top-level folder is warranted instead of inventing one silently.
