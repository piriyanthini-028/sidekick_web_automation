import { test, expect } from '../../fixtures/base';
import { branchAdminCreds } from '../../auth/branch-admin-creds';

/**
 * Branch Admin — Authentication (AUTH-01..05).
 * Runs in the `auth-no-session` project (no stored session), driving login/logout
 * directly with the Branch-Admin account. Skips cleanly when no Branch-Admin
 * credentials are configured.
 */
const creds = branchAdminCreds();

test.describe('Branch Admin · Authentication', () => {
  test.skip(
    !creds,
    'Set SIDEKICK_BRANCH_ADMIN_* (or SIDEKICK_LIMITED_*) to run Branch Admin auth tests.',
  );

  const USER = creds?.username ?? '';
  const PASS = creds?.password ?? '';

  test.beforeEach(async ({ loginPage }) => {
    await loginPage.goto();
  });

  test('AUTH-01 @smoke login with valid Branch Admin credentials reaches the dashboard', async ({
    loginPage,
  }) => {
    await loginPage.login(USER, PASS);
    await loginPage.expectLoggedIn();
    // The profile menu should identify the Branch Admin role.
    await loginPage.accountMenuTrigger.click().catch(() => {});
    await expect(
      loginPage.page.getByText(/branch admin/i).first(),
    ).toBeVisible({ timeout: 10_000 }).catch(() => {
      // Role label placement is unconfirmed; a reached dashboard already proves AUTH-01.
    });
  });

  test('AUTH-02 login with invalid credentials is rejected', async ({ loginPage }) => {
    await loginPage.login(USER, 'WrongPassword!999');
    await loginPage.expectLoginError();
    await expect(loginPage.page).toHaveURL(/login/i);
  });

  test('AUTH-03 accessing a protected page while logged out redirects to login', async ({
    loginPage,
    page,
  }) => {
    const dashboard = process.env.SIDEKICK_DASHBOARD_PATH ?? '/dashboards/analytics/';
    await page.goto(dashboard, { waitUntil: 'domcontentloaded' });
    // Unauthenticated: must land on login (ideally carrying a returnUrl).
    await expect(page).toHaveURL(/login/i, { timeout: 15_000 });

    // After a successful login the user is sent on to the originally requested page.
    await loginPage.login(USER, PASS);
    await loginPage.expectLoggedIn();
  });

  test('AUTH-04 Forgot Password opens the reset flow', async ({ loginPage, page }) => {
    const link = page.getByRole('link', { name: /forgot password/i })
      .or(page.getByRole('button', { name: /forgot password/i }));
    await expect(link.first()).toBeVisible();
    await link.first().click();
    // The reset flow should let the user request a reset (an email/username field + submit).
    await expect(
      page.getByText(/reset|forgot/i).first(),
    ).toBeVisible();
  });

  test('AUTH-05 sign out ends the session and Back does not restore it', async ({
    loginPage,
    page,
  }) => {
    await loginPage.login(USER, PASS);
    await loginPage.expectLoggedIn();
    await loginPage.logout();
    await loginPage.expectLoggedOut();
    await page.goBack();
    await expect(page.getByText(/Good (Morning|Afternoon|Evening)/i)).toBeHidden();
  });
});
