import { test, expect } from '../../fixtures/base';
import { roleByKey, roleCreds } from '../../auth/roles';

/**
 * Security Employee — Authentication.
 * Runs in the `security-employee-login` project (no stored session), driving
 * login/logout directly with the Security Employee account. Skips cleanly until
 * SIDEKICK_SECURITY_EMPLOYEE_USERNAME / SIDEKICK_SECURITY_EMPLOYEE_PASSWORD are
 * set in .env.
 *
 * This is a login/logout smoke stub. Add the Security Employee feature specs as
 * sibling files under tests/security-employee/ (one concern per file), mapping the
 * role's test sheet — the same pattern as tests/branch-admin/.
 */
const creds = roleCreds(roleByKey('security-employee')!);

test.describe('Security Employee · Authentication', () => {
  test.skip(
    !creds,
    'Set SIDEKICK_SECURITY_EMPLOYEE_USERNAME / SIDEKICK_SECURITY_EMPLOYEE_PASSWORD to run these tests.',
  );

  const USER = creds?.username ?? '';
  const PASS = creds?.password ?? '';

  test.beforeEach(async ({ loginPage }) => {
    await loginPage.goto();
  });

  test('@smoke login with valid Security Employee credentials reaches the dashboard', async ({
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
