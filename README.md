# SIDEKICK E2E Automation (Playwright + TypeScript)

End-to-end tests for the **SIDEKICK Facility Management System** — Sitrek Admin role.
Covers login/logout, the analytics dashboard (Client, Branch, User, Invoice cards),
sidebar navigation, the greeting banner, non-functional checks (console/a11y/API
error handling), and the Customer Admin / Branches / Invoices / Users / Roles list pages.

Tests are mapped to the Scenario IDs from the test-case sheet (`CL_*`, `BR_*`,
`UM_*`, `IN_*`, `SM_*`, `ADM_*`) plus added coverage (`LAYOUT-*`, `NAV-*`,
`HEADER-*`, `API-*`, `A11Y-*`, `RESP-*`, `SEC-*`).

## Quick start

```bash
npm install
npx playwright install        # download browser binaries (first run only)
cp .env.example .env          # then fill in your staging test account
npm test
```

### Required environment (`.env`)

| Variable | Purpose |
| --- | --- |
| `SIDEKICK_BASE_URL` | Environment under test (default: staging) |
| `SIDEKICK_LOGIN_PATH` | Login page path (adjust if not `/login`) |
| `SIDEKICK_DASHBOARD_PATH` | Dashboard landing (default `/dashboards/analytics/`) |
| `SIDEKICK_USERNAME` / `SIDEKICK_PASSWORD` | Sitrek Admin test account |
| `SIDEKICK_API_GLOB` | (optional) glob for the analytics API, used by error-handling tests |
| `SIDEKICK_LIMITED_USERNAME` / `_PASSWORD` | (optional) lower-privilege account |

Credentials are read **only** from env vars / CI secrets — never hard-coded.
`.env` and `auth/state.json` are git-ignored.

## How auth works (multi-role)

Roles are declared once in **`auth/roles.ts`** (`ROLES` array). For each role,
`auth/global-setup.ts` logs in and saves its session to `auth/<role>-state.json`,
and `playwright.config.ts` generates the matching projects automatically — so
adding a role is one entry in `roles.ts` + a `tests/<role>/` folder + credentials
in `.env`. Authenticated projects reuse the saved state, so tests don't re-login
each time. Each role's `tests/<role>/<role>.login.spec.ts` runs in its own
**no-session** project to test login/logout behaviour directly.

A `required` role (Sitrek Admin) fails the run fast if its credentials are
missing; any other role writes an empty state and its specs self-skip
(`hasRoleCreds('<role>')`), so the suite stays green without that account.

## Useful commands

```bash
npm run test:dashboard   # dashboard specs only
npm run test:auth        # login/logout specs
npm run test:smoke       # @smoke-tagged critical path
npm run test:ui          # interactive UI mode
npm run report           # open the last HTML report
npm run codegen          # record selectors against the app
```

### Run by role

```bash
npx playwright test --project=sitrek-admin         # Sitrek Admin screens (authenticated)
npx playwright test --project=sitrek-admin-login   # Sitrek Admin login/logout (no session)
npx playwright test --project=sitrek-admin-mobile  # @responsive specs on Pixel 7
npx playwright test --project=branch-admin         # Branch Admin screens
npx playwright test --project=branch-admin-login   # Branch Admin AUTH-* (no session)
npx playwright test                                # everything, all roles
```

Projects are generated per role from `auth/roles.ts`: `<role>` (authenticated
desktop), `<role>-login` (no-session login/logout), and `<role>-mobile` for roles
flagged `mobile: true` (runs `@responsive` on a Pixel 7 viewport).

## Project layout

```
auth/roles.ts             Role registry — projects + auth are generated from this
auth/global-setup.ts      Log in each role once, persist auth/<role>-state.json
fixtures/base.ts          Injects all page objects into tests
pages/                    Page Objects (all locators live here)
pages/branch-admin/       Branch-Admin-only page objects + paths.ts
utils/helpers.ts          Number/percent parsing, rate math
tests/sitrek-admin/       Sitrek Admin suite (login spec + dashboard/customer-admin/
                          branches/invoices/users/roles/permissions/security/events)
tests/branch-admin/       Branch Admin suite (login spec + AUTH/DASH/CLNT/EMP/… specs)
```

## Important notes before the first green run

1. **Selectors.** The dashboard was inspected live, so those locators are grounded
   in the real UI. The **login screen and inner list pages were not** — their
   locators use resilient role/label/text strategies and best-guess paths
   (`/apps/client/list/` is confirmed from the dashboard; branches/invoices/users/
   roles paths are assumptions). Everything is centralised in `pages/`, so fixing
   one is a one-line change. **Recommended:** ask the dev team to add
   `data-testid` attributes to cards, stat tiles, nav items, table rows and the
   login fields — then swap the getters in `pages/` for `getByTestId(...)`.

2. **Mutating (CRUD) scenarios** — `CL_07/08`, `BR_06/07`, `UM_05`, `IN_06`, and
   the add/edit/deactivate flows on list pages — are present but marked
   `test.fixme()` so they don't pollute staging. To enable them, add an **API
   seeding/teardown layer** (create the record via API in `beforeEach`, assert the
   dashboard reflects it, then clean up in `afterEach`). This keeps them
   deterministic and safe to run in parallel.

3. **Data-dependent assertions.** Counts are asserted against live values read from
   the UI (and cross-checked against list pages), not hardcoded examples. The
   Invoice specs auto-detect the empty state (staging currently has 0 invoices) and
   skip the seeded-data assertions when appropriate.

4. **Zero-data states** (`CL_09`) need a dedicated empty tenant and are `fixme`
   until one exists.

5. **Accessibility contrast** (`A11Y-03`) is scaffolded — add `@axe-core/playwright`
   to run a full axe scan.

## Branch Admin suite

The Branch Admin role lives under `tests/branch-admin/` (authenticated) plus
`tests/branch-admin/branch-admin.login.spec.ts` (login/logout). It maps the Branch
Admin test sheet: `AUTH-*`, `DASH-01`, `CLNT-*`, `EMP-*`, `SITE-*`, `QR-*`, `LTR-*`,
`PHN-*`, `BRL-*`, `BVR-*`, `INC-*`, `RPT-*`, `USR-*`, `ROL-*`, `PRF-*`, `SUP-*`.

```bash
# Branch Admin account (falls back to SIDEKICK_LIMITED_* if unset)
SIDEKICK_BRANCH_ADMIN_USERNAME=...   # in .env
SIDEKICK_BRANCH_ADMIN_PASSWORD=...

npx playwright test --project=branch-admin          # authenticated Branch-Admin screens
npx playwright test --project=branch-admin-login    # AUTH-* (no-session)
```

How it fits the architecture:

- **Projects.** `global-setup` logs in as the Branch Admin and saves
  `auth/branch-admin-state.json`; the generated `branch-admin` project reuses that
  session, and `branch-admin-login` runs the AUTH-* specs with no session.
- **No credentials?** Specs self-skip (`hasRoleCreds('branch-admin')`), and setup
  writes an empty state so the project still loads — the suite stays green without a
  Branch-Admin account.
- **Page objects** live in `pages/branch-admin/`. Confirmed routes (Clients, Users,
  Roles, Permissions) reuse the Sitrek-Admin page objects; Branch-Admin-only screens
  have their own. **Routes were not inspected live** — all paths are best-guesses
  centralised in `pages/branch-admin/paths.ts` and overridable via `BA_*` env vars.
- **Mutating scenarios** (`CLNT-02`, `EMP-02`, `SITE-02`, `QR-02/03`, `LTR-02`,
  `PHN-02`, `BRL-01` write, `INC-02` write, `USR-02`, `ROL-01` write, `PRF-01`) are
  `test.fixme()` with the full flow implemented in the page objects — enable them
  once an API seed/teardown layer exists (same policy as the Sitrek CRUD specs).
- **`SUP-01`/`SUP-02`** are written as real regression guards and are **expected to
  be RED** (the sheet records both as FAIL) — deliberately not masked, so the
  failing test keeps flagging the genuine app defect.

## Traceability

Each test title starts with its Scenario ID, so the Playwright HTML/JUnit report
doubles as a run-status view against the test-case sheet. The `junit.xml` output
(`test-results/junit.xml`) can feed TestRail/Xray or CI dashboards.
