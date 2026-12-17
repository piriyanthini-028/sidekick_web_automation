import { test, expect } from '../../fixtures/base';
import { roleByKey, roleCreds } from '../../auth/roles';

/**
 * Organization Owner — Authentication.
 * Runs in the `org-owner-login` project (no stored session), driving login/logout
 * directly with the Organization Owner account. Skips cleanly until
 * SIDEKICK_ORG_OWNER_USERNAME / SIDEKICK_ORG_OWNER_PASSWORD are set in .env.
 *
 * This is a login/logout smoke stub. Add the Organization Owner feature specs as
 * sibling files under tests/org-owner/ (one concern per file), mapping the role's
 * test sheet — the same pattern as tests/branch-admin/.
 */
const creds = roleCreds(roleByKey('org-owner')!);

test.describe('Organization Owner · Authentication', () => {
  test.skip(
    !creds,
    'Set SIDEKICK_ORG_OWNER_USERNAME / SIDEKICK_ORG_OWNER_PASSWORD to run these tests.',
  );

  const USER = creds?.username ?? '';
  const PASS = creds?.password ?? '';

  test.beforeEach(async ({ loginPage }) => {
    await loginPage.goto();
  });

  test('@smoke login with valid Organization Owner credentials reaches the dashboard', async ({
    loginPage,
  }) => {
    await loginPage.login(USER, PASS);
    await loginPage.expectLoggedIn();
  });

  test('login with invalid credentials is rejected', async ({ loginPage, page }) => {
    await loginPage.login(USER, 'WrongPassword!999');
    await loginPage.expectLoginError();
    await expect(page).toHaveURL(/login/i);
  });

  test('sign out ends the session and Back does not restore it', async ({ loginPage, page }) => {
    await loginPage.login(USER, PASS);
    await loginPage.expectLoggedIn();
    await loginPage.logout();
    await loginPage.expectLoggedOut();
    await page.goBack();
    await expect(page.getByText(/Good (Morning|Afternoon|Evening)/i)).toBeHidden();
  });
});
