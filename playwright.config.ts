import { defineConfig, devices, type Project } from '@playwright/test';
import dotenv from 'dotenv';
import { ROLES } from './auth/roles';

dotenv.config();

const BASE_URL = process.env.SIDEKICK_BASE_URL ?? 'https://staging.spektrasolutions.com';

// Login/logout specs are named <key>.login.spec.ts and run with NO stored session
// (they exercise authentication themselves). Everything else under a role's folder
// runs authenticated, reusing that role's saved state.
const LOGIN_SPEC = /\.login\.spec\.ts$/;

/**
 * Build the Playwright projects for every role in the registry (auth/roles.ts):
 *
 *   <key>         authenticated desktop run of tests/<key>/ (skips its login spec,
 *                 and @responsive specs which are mobile-only)
 *   <key>-login   no-session run of tests/<key>/<key>.login.spec.ts (serial)
 *   <key>-mobile  (mobile roles only) @responsive specs on a mobile device
 *
 * Run one role:   npx playwright test --project=branch-admin
 * Run its login:  npx playwright test --project=branch-admin-login
 * Run everything: npx playwright test
 */
function projectsForRoles(): Project[] {
  const projects: Project[] = [];

  for (const role of ROLES) {
    const testDir = `./tests/${role.key}`;

    // Authenticated desktop project.
    projects.push({
      name: role.key,
      testDir,
      testIgnore: LOGIN_SPEC,
      grepInvert: /@responsive/,
      use: {
        ...devices['Desktop Chrome'],
        storageState: role.statePath,
      },
    });

    // No-session login/logout project (serial: concurrent fresh logins throttle
    // the shared staging account and delay the invalid-credentials error).
    projects.push({
      name: `${role.key}-login`,
      testDir,
      testMatch: LOGIN_SPEC,
      fullyParallel: false,
      use: {
        ...devices['Desktop Chrome'],
        storageState: { cookies: [], origins: [] },
      },
    });

    // Mobile project for responsive specs (tagged @responsive).
    if (role.mobile) {
      projects.push({
        name: `${role.key}-mobile`,
        testDir,
        testIgnore: LOGIN_SPEC,
        grep: /@responsive/,
        use: {
          ...devices['Pixel 7'],
          storageState: role.statePath,
        },
      });
    }
  }

  return projects;
}

export default defineConfig({
  testDir: './tests',
  // Shared, authenticated storage state produced by the global setup (one per role).
  globalSetup: './auth/global-setup.ts',
  timeout: 45_000,
  expect: { timeout: 10_000 },
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  // This suite runs against a shared, eventually-consistent staging backend: a just-written
  // record can lag its indexed/aggregated read by a variable tail under full parallel load.
  // Those transient misses are absorbed on retry (the data does converge), while genuine
  // failures — the intentional A11Y red flags and any real regression — fail deterministically
  // on every attempt and are still reported. So retry locally as well as in CI.
  retries: 2,
  workers: process.env.CI ? 2 : undefined,
  reporter: [
    ['list'],
    ['html', { open: 'never' }],
    ['junit', { outputFile: 'test-results/junit.xml' }],
  ],
  use: {
    baseURL: BASE_URL,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    actionTimeout: 15_000,
    navigationTimeout: 30_000,
  },
  projects: projectsForRoles(),
});
