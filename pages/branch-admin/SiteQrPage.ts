import { type Page, type Locator, expect } from '@playwright/test';
import { BaListPage } from './BaListPage';
import { BA_PATHS } from './paths';

/**
 * Site QR Management (QR-01/02/03).
 * Table columns: BUSINESS NAME, SITE NAME, SITE CODE, ADDRESS, ASSIGNED CSM, QR STATUS.
 * Row actions: Regenerate QR (QR stays Active), Mark Inactive (QR status -> Inactive).
 */
export class SiteQrPage extends BaListPage {
  constructor(page: Page) {
    super(page, {
      path: BA_PATHS.siteQr,
      title: /Site QR Management|QR Management/i,
    });
  }

  /** The confirmation dialog's confirm button. */
  get confirmButton(): Locator {
    return this.page
      .locator('[role="dialog"]')
      .getByRole('button', { name: /confirm|regenerate|yes|ok|mark inactive/i })
      .first();
  }

  /** QR-status chip text within a given row (e.g. "ACTIVE" / "INACTIVE"). */
  async qrStatusOf(text: string | RegExp): Promise<string> {
    await this.page.waitForLoadState('networkidle').catch(() => {});
    const chip = this.rowByText(text).getByText(/^(ACTIVE|INACTIVE)$/i).last();
    return (await chip.innerText().catch(() => '')).trim().toUpperCase();
  }

  /** Invoke a named row action (e.g. "Regenerate QR", "Mark Inactive") and confirm. */
  async runRowAction(rowText: string | RegExp, action: RegExp): Promise<void> {
    await this.openRowActions(rowText);
    await this.page.getByRole('menuitem', { name: action }).first().click();
    if (await this.confirmButton.isVisible().catch(() => false)) {
      await this.confirmButton.click();
    }
    await this.page.waitForLoadState('networkidle').catch(() => {});
    await this.page.waitForTimeout(800);
  }

  async expectRowActionsAvailable(rowText: string | RegExp): Promise<void> {
    await this.openRowActions(rowText);
    await expect(
      this.page.getByRole('menuitem', { name: /regenerate|mark inactive|view/i }).first(),
    ).toBeVisible();
    await this.page.keyboard.press('Escape').catch(() => {});
  }
}
