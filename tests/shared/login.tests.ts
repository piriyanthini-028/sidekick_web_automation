import { test, expect } from '../../fixtures/base';
import { roleByKey, roleCreds } from '../../auth/roles';

/**
 * Shared login tests, run once per role from tests/<role>/<role>.login.spec.ts.
 * The login page and URL are the same for every role; only the account differs, so
 * every role runs the identical set below. A role without credentials in .env skips.
 */

/** Optional sheet IDs per scenario, prefixed to the test title (e.g. "ADM_001 / SM_02"). */
export type LoginTestIds = Partial<
  Record<
    | 'pageLoads'
    | 'valid'
    | 'enterKey'
    | 'wrongEmail'
    | 'wrongPassword'
    | 'blank'
    | 'usernameEmpty'
    | 'passwordEmpty'
    | 'bothWrong'
    | 'protectedRedirect'
    | 'forgotPassword'
    | 'logout',
    string
  >
>;

const WRONG_EMAIL = 'no-such-user-xyz@example.com';
const WRONG_PASSWORD = 'WrongPassword!999';

export function defineLoginTests(roleKey: string, ids: LoginTestIds = {}): void {
  const role = roleByKey(roleKey);
  if (!role) throw new Error(`Unknown role "${roleKey}" (see auth/roles.ts)`);
  const creds = roleCreds(role);

  const title = (scenario: string, id?: string) => (id ? `${id} ${scenario}` : scenario);

  test.describe(`${role.label} · Authentication`, () => {
    test.skip(!creds, `Set ${role.userEnv} / ${role.passEnv} to run ${role.label} login tests.`);

    const USER = creds?.username ?? '';
    const PASS = creds?.password ?? '';

    test.beforeEach(async ({ loginPage }) => {
      await loginPage.goto();
    });

    test(title('@smoke login page loads', ids.pageLoads), async ({ loginPage }) => {
      await expect(loginPage.usernameInput).toBeVisible();
      await expect(loginPage.passwordInput).toBeVisible();
      await expect(loginPage.loginButton).toBeVisible();
    });

    test(title(`@smoke login with valid ${role.label} credentials reaches the dashboard`, ids.valid), async ({
      loginPage,
    }) => {
      await loginPage.login(USER, PASS);
      await loginPage.expectLoggedIn();
    });

    test(title('login using the Enter key', ids.enterKey), async ({ loginPage }) => {
      await loginPage.loginWithEnter(USER, PASS);
      await loginPage.expectLoggedIn();
    });

    test(title('login with wrong email and correct password is rejected', ids.wrongEmail), async ({
      loginPage,
      page,
    }) => {
      await loginPage.login(WRONG_EMAIL, PASS);
      await loginPage.expectLoginError();
      await expect(page).toHaveURL(/login/i);
    });

    test(title('login with correct email and wrong password is rejected', ids.wrongPassword), async ({
      loginPage,
      page,
    }) => {
      await loginPage.login(USER, WRONG_PASSWORD);
      await loginPage.expectLoginError();
      await expect(page).toHaveURL(/login/i);
    });

    test(title('login with blank fields shows required-field validation', ids.blank), async ({
      loginPage,
      page,
    }) => {
      await loginPage.loginButton.click();
      await loginPage.expectLoginError();
      await expect(page).toHaveURL(/login/i);
    });

    test(title('login with username empty is rejected', ids.usernameEmpty), async ({ loginPage }) => {
      await loginPage.passwordInput.fill(PASS);
      await loginPage.loginButton.click();
      await loginPage.expectLoginError();
    });

    test(title('login with password empty is rejected', ids.passwordEmpty), async ({ loginPage }) => {
      await loginPage.usernameInput.fill(USER);
      await loginPage.loginButton.click();
      await loginPage.expectLoginError();
    });

    test(title('login with wrong email and wrong password is rejected', ids.bothWrong), async ({
      loginPage,
      page,
    }) => {
      await loginPage.login(WRONG_EMAIL, WRONG_PASSWORD);
      await loginPage.expectLoginError();
      await expect(page).toHaveURL(/login/i);
    });

    test(title('accessing a protected page while logged out redirects to login', ids.protectedRedirect), async ({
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

    test(title('Forgot Password opens the reset flow', ids.forgotPassword), async ({ page }) => {
      const link = page
        .getByRole('link', { name: /forgot password/i })
        .or(page.getByRole('button', { name: /forgot password/i }));
      await expect(link.first()).toBeVisible();
      await link.first().click();
      // The reset flow should let the user request a reset (an email/username field + submit).
      await expect(page.getByText(/reset|forgot/i).first()).toBeVisible();
    });

    test(title('sign out ends the session and Back does not restore it', ids.logout), async ({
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
}
