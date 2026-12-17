import { type Page, type Locator, expect } from '@playwright/test';

/**
 * Login / Logout page object.
 *
 * NOTE ON SELECTORS: the login screen was not inspected directly, so the field
 * locators below use resilient role/label/placeholder strategies with fallbacks.
 * If your login markup differs, this is the ONE place to adjust them.
 * Recommend asking the dev team to add data-testid="username|password|login-submit".
 */
export class LoginPage {
  readonly page: Page;
  readonly loginPath = process.env.SIDEKICK_LOGIN_PATH ?? '/login';
  readonly dashboardPath = process.env.SIDEKICK_DASHBOARD_PATH ?? '/dashboards/analytics/';

  constructor(page: Page) {
    this.page = page;
  }

  // --- Locators (centralised) ---
  get usernameInput(): Locator {
    // Try common labels first, then any non-password textbox.
    return this.page
      .getByLabel(/user\s?name|email/i)
      .or(this.page.getByPlaceholder(/user\s?name|email/i))
      .first();
  }

  get passwordInput(): Locator {
    return this.page
      .getByLabel(/password/i)
      .or(this.page.locator('input[type="password"]'))
      .first();
  }

  get loginButton(): Locator {
    return this.page.getByRole('button', { name: /log\s?in|sign\s?in/i });
  }

  /** Inline validation / error message area (invalid creds, required fields). */
  get errorMessage(): Locator {
    return this.page.getByText(/invalid|incorrect|required|cannot be empty|do not match/i);
  }

  // --- Actions ---
  async goto(): Promise<void> {
    await this.page.goto(this.loginPath, { waitUntil: 'domcontentloaded' });
  }

  async login(username: string, password: string): Promise<void> {
    await this.usernameInput.fill(username);
    await this.passwordInput.fill(password);
    await this.loginButton.click();
  }

  /** Submit by pressing Enter from the password field (SM_03). */
  async loginWithEnter(username: string, password: string): Promise<void> {
    await this.usernameInput.fill(username);
    await this.passwordInput.fill(password);
    await this.passwordInput.press('Enter');
  }

  async expectLoggedIn(): Promise<void> {
    // The dashboard greeting banner is a reliable "logged in" signal.
    await this.page.waitForURL(new RegExp(this.dashboardPath.replace(/\//g, '\\/') + '|/dashboards'), {
      timeout: 30_000,
    });
    await expect(this.page.getByText(/Good (Morning|Afternoon|Evening)/i)).toBeVisible();
  }

  async expectLoginError(): Promise<void> {
    await expect(this.errorMessage.first()).toBeVisible();
  }

  /** The header account-menu trigger: the top-right avatar. */
  get accountMenuTrigger(): Locator {
    return this.page.locator('.MuiAvatar-root').first();
  }

  /** Logout via the header avatar menu's "Sign Out" item. */
  async logout(): Promise<void> {
    await this.accountMenuTrigger.click();
    await this.page.getByRole('menuitem', { name: /sign\s?out|log\s?out/i }).click();
    await this.page.waitForURL(/login/i).catch(() => {});
  }

  async expectLoggedOut(): Promise<void> {
    await expect(this.loginButton).toBeVisible();
  }
}
