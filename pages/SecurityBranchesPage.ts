import { type Locator, expect } from '@playwright/test';
import { ListPage } from './ListPage';

export type SecurityBranchInput = {
  branchName: string;
  branchCode?: string;
  address: string;
  managerName: string;
  managerEmail: string;
  managerPhone?: string;
  managerPassword: string;
};

/**
 * Security Branch Management — nav "Security Management" -> /apps/security/branches/.
 * Grid columns: BRANCH, CODE, ADDRESS, BRANCH MANAGER, ACTIONS. No search box.
 * Create/Edit open a modal ("Create Security Branch" / "Edit Security Branch").
 *
 * Note (verified against staging): this form shows NO field-level validation feedback
 * (no helper text, no aria-invalid). The reliable, important invariant for the empty /
 * invalid cases is therefore "the modal stays open and NO new row is created".
 */
export class SecurityBranchesPage extends ListPage {
  readonly path = '/apps/security/branches/';
  readonly title = /Security Branch Management/i;

  // This page has no plain page-title element matching a grid heading, so assert on
  // the list's own anchors (the grid + the Create button) instead of pageTitle.
  async expectLoaded(): Promise<void> {
    await expect(this.notFound).toHaveCount(0);
    await expect(this.grid).toBeVisible();
    await expect(this.createButton).toBeVisible();
  }

  get createButton(): Locator {
    return this.page.getByRole('button', { name: /create branch/i });
  }

  get saveButton(): Locator {
    return this.page.getByRole('button', { name: /save branch|update branch/i });
  }

  get modal(): Locator {
    return this.page
      .locator('.MuiModal-root, .MuiDialog-root, [role="dialog"]')
      .filter({ has: this.page.getByRole('textbox', { name: 'Branch Name *' }) })
      .last();
  }

  rowByName(name: string): Locator {
    return this.rows.filter({ hasText: name }).first();
  }

  private async fillForm(input: Partial<SecurityBranchInput>): Promise<void> {
    const m = this.modal;
    if (input.branchName !== undefined)
      await m.getByRole('textbox', { name: 'Branch Name *' }).fill(input.branchName);
    if (input.branchCode !== undefined)
      await m.getByRole('textbox', { name: 'Branch Code' }).fill(input.branchCode);
    if (input.address !== undefined)
      await m.getByRole('textbox', { name: 'Address *' }).fill(input.address);
    if (input.managerName !== undefined)
      await m.getByRole('textbox', { name: 'Manager Name *' }).fill(input.managerName);
    if (input.managerEmail !== undefined)
      await m.getByRole('textbox', { name: 'Manager Email *' }).fill(input.managerEmail);
    if (input.managerPhone !== undefined)
      await m.getByRole('textbox', { name: 'Manager Phone' }).fill(input.managerPhone);
    if (input.managerPassword !== undefined)
      await m.getByLabel(/Manager Password/).fill(input.managerPassword);
  }

  /** Open the Create modal, fill all fields with valid data, and save. */
  async createBranch(input: SecurityBranchInput): Promise<void> {
    await this.createButton.click();
    await this.fillForm(input);
    await this.saveButton.click();
    await this.page.waitForLoadState('networkidle').catch(() => {});
  }

  /** Open the Create modal and (optionally) fill some fields, without saving yet. */
  async openCreate(partial: Partial<SecurityBranchInput> = {}): Promise<void> {
    await this.createButton.click();
    await this.fillForm(partial);
  }

  /** True while the Create/Edit modal is still on screen. */
  async isModalOpen(): Promise<boolean> {
    return (await this.page.getByText(/Create Security Branch|Edit Security Branch/i).count()) > 0;
  }

  async cancelModal(): Promise<void> {
    await this.page.getByRole('button', { name: /^cancel$/i }).first().click();
    // Cancelling a dirty form pops a "Discard changes?" confirmation.
    const discard = this.page
      .locator('[role="dialog"]')
      .filter({ hasText: /discard changes/i })
      .getByRole('button', { name: /discard|yes|confirm|leave|ok/i });
    if (await discard.count()) await discard.first().click().catch(() => {});
    await this.page.waitForTimeout(300);
  }

  /** Open the Edit modal for the branch whose row contains `name`. */
  async openEditByName(name: string): Promise<void> {
    const row = this.rowByName(name);
    await row.getByRole('button').last().click();
    await this.page.getByRole('menuitem', { name: /edit/i }).click();
  }
}
