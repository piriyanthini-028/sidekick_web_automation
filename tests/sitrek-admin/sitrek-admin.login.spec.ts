import { test, expect } from '../../fixtures/base';

/**
 * Login / Logout  —  maps to ADM_001, ADM_002 and SM_01..SM_09.
 * Runs in the `auth-no-session` project (no stored session).
 */
const USER = process.env.SIDEKICK_USERNAME ?? '';
const PASS = process.env.SIDEKICK_PASSWORD ?? '';

test.describe('Authentication', () => {
  test.beforeEach(async ({ loginPage }) => {
    await loginPage.goto();
  });

  test('SM_01 @smoke login page loads', async ({ loginPage }) => {
    await expect(loginPage.usernameInput).toBeVisible();
    await expect(loginPage.passwordInput).toBeVisible();
    await expect(loginPage.loginButton).toBeVisible();
  });

  test('ADM_001 / SM_02 @smoke login with valid credentials loads the dashboard', async ({
    loginPage,
  }) => {
    await loginPage.login(USER, PASS);
    await loginPage.expectLoggedIn();
  });

  test('SM_03 login using the Enter key', async ({ loginPage }) => {
    await loginPage.loginWithEnter(USER, PASS);
    await loginPage.expectLoggedIn();
  });

  test('SM_04 login with invalid password is rejected', async ({ loginPage }) => {
    await loginPage.login(USER, 'WrongPassword!999');
    await loginPage.expectLoginError();
  });

  test('SM_05 login with invalid username is rejected', async ({ loginPage }) => {
    await loginPage.login('no-such-user-xyz', PASS);
    await loginPage.expectLoginError();
  });

  test('SM_06 login with both fields empty shows required-field validation', async ({
    loginPage,
  }) => {
    await loginPage.loginButton.click();
    await loginPage.expectLoginError();
    await expect(loginPage.page).toHaveURL(/login/i);
  });

  test('SM_07 login with username empty is rejected', async ({ loginPage }) => {
    await loginPage.passwordInput.fill(PASS);
    await loginPage.loginButton.click();
    await loginPage.expectLoginError();
  });

  test('SM_08 login with password empty is rejected', async ({ loginPage }) => {
    await loginPage.usernameInput.fill(USER);
    await loginPage.loginButton.click();
    await loginPage.expectLoginError();
  });

  test('ADM_001(logout) / SM_09 browser Back after logout does not expose the dashboard', async ({
    loginPage,
    page,
  }) => {
    await loginPage.login(USER, PASS);
    await loginPage.expectLoggedIn();
    await loginPage.logout();
    await loginPage.expectLoggedOut();
    await page.goBack();
    // Must not reveal the authenticated dashboard from cache.
    await expect(page.getByText(/Good (Morning|Afternoon|Evening)/i)).toBeHidden();
  });
});
