import { chromium, type FullConfig } from '@playwright/test';
import fs from 'node:fs';
import dotenv from 'dotenv';
import { LoginPage } from '../pages/LoginPage';
import { ROLES, roleCreds, type RoleDef } from './roles';

dotenv.config();

const EMPTY_STATE = JSON.stringify({ cookies: [], origins: [] });

/**
 * Log in once for a single role and save its authenticated browser state to
 * role.statePath. Every authenticated project for that role reuses the state
 * instead of logging in per test.
 *
 * - If the role has no credentials: a `required` role fails the whole run (fast,
 *   clear message); any other role writes an EMPTY state so its project still
 *   loads and its specs self-skip (they guard on hasRoleCreds(key)).
 * - If a non-required role's login throws, we likewise write an empty state and
 *   let its specs skip rather than failing the entire suite.
 *
 * Credentials come ONLY from environment variables (.env / CI secrets).
 */
async function setupRole(role: RoleDef, baseURL: string): Promise<void> {
  const creds = roleCreds(role);

  if (!creds) {
    if (role.required) {
      throw new Error(
        `[global-setup] Missing credentials for required role "${role.label}". ` +
          `Set ${role.userEnv} and ${role.passEnv} in .env before running the suite.`,
      );
    }
    fs.writeFileSync(role.statePath, EMPTY_STATE);
    console.warn(
      `[global-setup] No credentials for "${role.label}" (${role.userEnv}/${role.passEnv}` +
        (role.fallbackUserEnv ? ` or ${role.fallbackUserEnv}/${role.fallbackPassEnv}` : '') +
        `) — its authenticated specs will be skipped.`,
    );
    return;
  }

  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ baseURL });
    const login = new LoginPage(page);
    await login.goto();
    await login.login(creds.username, creds.password);
    await login.expectLoggedIn();
    await page.context().storageState({ path: role.statePath });
    console.log(`[global-setup] Logged in "${role.label}" → ${role.statePath}`);
  } catch (err) {
    if (role.required) {
      await browser.close();
      throw err;
    }
    // Don't fail the whole run if only a non-required role is misconfigured.
    fs.writeFileSync(role.statePath, EMPTY_STATE);
    console.warn(`[global-setup] "${role.label}" login failed; its specs will be skipped. ${err}`);
  } finally {
    await browser.close();
  }
}

/**
 * Global setup: prepares an authenticated session for every role in the registry
 * (auth/roles.ts). Required roles must succeed; optional roles self-skip when
 * their credentials are absent or their login fails.
 */
async function globalSetup(_config: FullConfig) {
  const baseURL = process.env.SIDEKICK_BASE_URL;
  if (!baseURL) {
    throw new Error(
      'Missing SIDEKICK_BASE_URL. Copy .env.example to .env and set SIDEKICK_BASE_URL ' +
        'plus the credentials for each role before running the suite.',
    );
  }

  for (const role of ROLES) {
    await setupRole(role, baseURL);
  }
}

export default globalSetup;
