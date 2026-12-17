import { type Page, type Locator, expect } from '@playwright/test';
import { BA_PATHS } from './paths';

/**
 * Profile (PRF-01 edit profile, PRF-02 dark mode).
 * Reached from the top-right avatar menu ("Edit Profile" / "Dark"). The dark-mode
 * preference is expected to persist across pages.
 */
export class ProfilePage {
  readonly page: Page;
  readonly path = BA_PATHS.profile;

  constructor(page: Page) {
    this.page = page;
  }

  get avatarTrigger(): Locator {
    return this.page.locator('.MuiAvatar-root').first();
  }

  /** Ensure we are on a logged-in app page (the avatar lives in the app header, not on
   *  about:blank), so the account menu can actually be opened. */
  private async ensureOnApp(): Promise<void> {
    if (!/\/apps\/|\/dashboards\//.test(this.page.url())) {
      await this.page.goto(BA_PATHS.dashboard, { waitUntil: 'domcontentloaded' });
      await this.page.waitForLoadState('networkidle').catch(() => {});
    }
    await this.avatarTrigger.waitFor({ state: 'visible', timeout: 15_000 }).catch(() => {});
  }

  async openAccountMenu(): Promise<void> {
    await this.ensureOnApp();
    await this.avatarTrigger.click();
    await this.page.waitForTimeout(300);
  }

  // --- PRF-01: Edit Profile ---
  async openEditProfile(): Promise<void> {
    await this.openAccountMenu();
    const item = this.page.getByRole('menuitem', { name: /edit profile|profile|my account/i }).first();
    if (await item.isVisible().catch(() => false)) {
      await item.click();
      await this.page.waitForLoadState('domcontentloaded').catch(() => {});
    } else {
      await this.page.goto(this.path, { waitUntil: 'domcontentloaded' });
    }
  }

  get saveButton(): Locator {
    return this.page.getByRole('button', { name: /save|update/i }).first();
  }

  get successMessage(): Locator {
    return this.page.getByText(/saved|updated|success/i);
  }

  async expectLoaded(): Promise<void> {
    await expect(this.page.getByText(/Page Not Found/i)).toHaveCount(0);
    await expect(this.saveButton.or(this.page.getByRole('textbox').first()).first()).toBeVisible();
  }

  // --- PRF-02: Dark mode ---
  /** Document theme signal: MUI toggles a `data-mui-color-scheme`/`dark` marker. */
  async isDark(): Promise<boolean> {
    return this.page.evaluate(() => {
      const html = document.documentElement;
      const body = document.body;
      const scheme =
        html.getAttribute('data-mui-color-scheme') ??
        html.getAttribute('data-theme') ??
        body.getAttribute('data-mui-color-scheme') ??
        '';
      if (/dark/i.test(scheme)) return true;
      const bg = getComputedStyle(body).backgroundColor;
      const m = bg.match(/\d+/g);
      if (m && m.length >= 3) {
        const [r, g, b] = m.map(Number);
        return r + g + b < 160; // dark background heuristic
      }
      return false;
    });
  }

  async toggleDarkMode(): Promise<void> {
    await this.openAccountMenu();
    const item = this.page.getByRole('menuitem', { name: /dark|theme/i }).first();
    if (await item.isVisible().catch(() => false)) {
      await item.click();
    } else {
      // Fallback: a standalone theme toggle button in the header.
      await this.page.getByRole('button', { name: /dark|theme|mode/i }).first().click().catch(() => {});
    }
    await this.page.waitForTimeout(500);
  }
}
