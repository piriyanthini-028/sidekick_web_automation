import { type Page, type Locator, expect } from '@playwright/test';
import { BA_PATHS } from './paths';

/**
 * Branch Release (BRL-01) — "Phone Pool & Release > Branch Release".
 * Release a CSM to another branch. The action is recorded in Release history and
 * the CSM shows as incoming at the target branch.
 */
export class BranchReleasePage {
  readonly page: Page;
  readonly path = BA_PATHS.branchRelease;

  constructor(page: Page) {
    this.page = page;
  }

  async goto(): Promise<void> {
    await this.page.goto(this.path, { waitUntil: 'domcontentloaded' });
  }

  get notFound(): Locator {
    return this.page.getByText(/Page Not Found/i);
  }

  get releaseButton(): Locator {
    return this.page.getByRole('button', { name: /release csm/i });
  }

  get releaseHistory(): Locator {
    return this.page.getByText(/release history/i);
  }

  get successMessage(): Locator {
    return this.page.getByText(/success|released|incoming/i);
  }

  async expectLoaded(): Promise<void> {
    await expect(this.notFound).toHaveCount(0);
    await expect(this.releaseButton.or(this.releaseHistory).first()).toBeVisible();
  }

  private get dialog(): Locator {
    return this.page
      .locator('.MuiModal-root, .MuiDialog-root, [role="dialog"]')
      .filter({ has: this.page.getByRole('button', { name: /confirm|release|submit/i }) })
      .last();
  }

  private async selectFirst(index: number): Promise<string> {
    const combo = this.dialog.getByRole('combobox').nth(index);
    await combo.click();
    await this.page.waitForTimeout(300);
    const opts = this.page.getByRole('option');
    const n = await opts.count();
    for (let i = 0; i < n; i++) {
      const label = (await opts.nth(i).innerText()).trim();
      if (label && !/^(none|select)/i.test(label)) {
        await opts.nth(i).click();
        await this.page.waitForTimeout(200);
        return label;
      }
    }
    await this.page.keyboard.press('Escape');
    return '';
  }

  async openReleaseForm(): Promise<void> {
    await this.releaseButton.click();
    await this.dialog.getByRole('button', { name: /confirm|release|submit/i }).first().waitFor({ state: 'visible' });
  }

  async selectCsm(): Promise<string> {
    return this.selectFirst(0);
  }

  async selectTargetBranch(): Promise<string> {
    return this.selectFirst(1);
  }

  async confirm(): Promise<void> {
    await this.dialog.getByRole('button', { name: /confirm|release|submit/i }).first().click();
    await this.page.waitForLoadState('networkidle').catch(() => {});
  }
}
