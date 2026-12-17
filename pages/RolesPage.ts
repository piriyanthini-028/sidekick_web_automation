import { type Locator, expect } from '@playwright/test';
import { ListPage } from './ListPage';

/**
 * Roles & Permissions — nav "Roles" -> /apps/roles/.
 *
 * Unlike the other admin screens this is a CARD layout, not a grid: each role
 * renders as a card with an "Edit Role" action. So it overrides the grid-based
 * members of ListPage.
 */
export class RolesPage extends ListPage {
  readonly path = '/apps/roles/';
  readonly title = /Roles List/i;

  /** Each role card exposes an "Edit Role" link. */
  get roleCards(): Locator {
    return this.page.getByRole('link', { name: /edit role/i });
  }

  override async expectLoaded(): Promise<void> {
    await expect(this.notFound).toHaveCount(0);
    await expect(this.pageTitle).toBeVisible();
    await expect(this.page.getByRole('button', { name: /add role/i })).toBeVisible();
  }

  override async rowCount(): Promise<number> {
    await this.pageTitle.waitFor({ state: 'visible' }).catch(() => {});
    return this.roleCards.count();
  }

  // ---------------------------------------------------------------------------
  // Add Role (ADM_051 permission checkboxes / ADM_054 validation)
  // ---------------------------------------------------------------------------

  get addRoleButton(): Locator {
    return this.page.getByRole('button', { name: /add role/i });
  }

  get roleNameInput(): Locator {
    return this.page.getByRole('textbox').first();
  }

  get selectAllCheckbox(): Locator {
    return this.page.getByRole('checkbox').first();
  }

  get submitButton(): Locator {
    return this.page.getByRole('button', { name: /^submit$/i });
  }

  get validationErrors(): Locator {
    return this.page.getByText(/valide role name|role name|required/i);
  }

  async openAddForm(): Promise<void> {
    await this.addRoleButton.click();
    await this.selectAllCheckbox.waitFor({ state: 'visible' });
  }

  async isModalOpen(): Promise<boolean> {
    return (await this.page.getByRole('checkbox').count()) > 0;
  }

  async cancelModal(): Promise<void> {
    await this.page
      .getByRole('button', { name: /^cancel$/i })
      .first()
      .click()
      .catch(() => {});
    await this.page.keyboard.press('Escape').catch(() => {});
    await this.page.waitForTimeout(300);
  }

  /** How many permission checkboxes are currently checked. */
  async checkedCount(): Promise<number> {
    const cbs = this.page.getByRole('checkbox');
    const n = await cbs.count();
    let c = 0;
    for (let i = 0; i < n; i++) if (await cbs.nth(i).isChecked()) c++;
    return c;
  }

  async checkboxCount(): Promise<number> {
    return this.page.getByRole('checkbox').count();
  }

  /** Toggle the "Select All" checkbox (click, not check/uncheck, as it is tri-state). */
  async toggleSelectAll(): Promise<void> {
    await this.selectAllCheckbox.click();
    await this.page.waitForTimeout(400);
  }

  /** Toggle one individual permission checkbox by index (0 is Select All). */
  async toggleCheckbox(index: number): Promise<void> {
    await this.page.getByRole('checkbox').nth(index).click();
    await this.page.waitForTimeout(300);
  }
}
