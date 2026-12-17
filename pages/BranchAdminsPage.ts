import { type Locator, expect } from '@playwright/test';
import { ListPage } from './ListPage';

export type BranchAdminInput = {
  branch: string;
  fullName: string;
  email: string;
  phone: string;
};

/**
 * Branch Admins list — nav "Branch Admins" -> /apps/branches/branch-admin/.
 * A branch-admin record links an admin (name/email/phone) to a branch, which is
 * how a branch becomes "assigned" on the dashboard.
 */
export class BranchAdminsPage extends ListPage {
  readonly path = '/apps/branches/branch-admin/';
  readonly title = /Branch Admins/i;

  /** The data row whose cells contain `text` (e.g. a branch or admin name). */
  rowByText(text: string): Locator {
    return this.rows.filter({ hasText: text }).first();
  }

  /** The open "Add Branch Admin" modal (scoped by its "Full Name" field so we don't
   *  hit the grid's pagination combobox). */
  private get dialog(): Locator {
    return this.page
      .locator('.MuiModal-root, .MuiDialog-root')
      .filter({ has: this.page.getByRole('textbox', { name: 'Full Name' }) })
      .last();
  }

  /** Open a fresh Add modal and select `branch` in the Branch select, retrying until
   *  the (possibly just-created, eventually-consistent) branch option appears. */
  async openAddSelectBranch(branch: string): Promise<void> {
    const option = this.page.getByRole('option', { name: branch, exact: true });
    const maxAttempts = 12;
    for (let attempt = 0; ; attempt++) {
      await this.page.getByRole('button', { name: /add branch admin/i }).click();
      await this.dialog.getByRole('combobox').first().click();
      if (await option.count()) break;
      if (attempt >= maxAttempts) {
        await option.waitFor({ state: 'visible', timeout: 5_000 });
        break;
      }
      await this.page.keyboard.press('Escape');
      await this.page.keyboard.press('Escape');
      // Back off progressively — a just-created branch is eventually-consistent and can lag
      // appearing in the select for longer under full-suite parallel load.
      await this.page.waitForTimeout(2_000 + attempt * 500);
      await this.page.reload({ waitUntil: 'domcontentloaded' });
      await this.page.waitForLoadState('networkidle').catch(() => {});
    }
    await option.first().click();
  }

  /** Open a fresh Add modal and select the FIRST real branch already in the dropdown
   *  (not a placeholder). Avoids the eventual-consistency lag of a just-created branch
   *  appearing in the select. Returns the chosen branch label. */
  async openAddSelectFirstBranch(): Promise<string> {
    await this.page.getByRole('button', { name: /add branch admin/i }).click();
    await this.dialog.getByRole('combobox').first().click();
    const options = this.page.getByRole('option');
    await options.first().waitFor({ state: 'visible' });
    const count = await options.count();
    for (let i = 0; i < count; i++) {
      const label = (await options.nth(i).innerText()).trim();
      if (label && !/^(select|none|choose)/i.test(label)) {
        await options.nth(i).click();
        return label;
      }
    }
    await options.first().click();
    return (await options.first().innerText()).trim();
  }

  /** Create a branch-admin on the first existing branch; returns that branch label. */
  async addBranchAdminOnAnyBranch(fullName: string, email: string, phone: string): Promise<string> {
    const branch = await this.openAddSelectFirstBranch();
    await this.fillAdminFields(fullName, email, phone);
    await this.submitButton.click();
    await this.page.waitForLoadState('networkidle').catch(() => {});
    return branch;
  }

  async fillAdminFields(fullName: string, email: string, phone: string): Promise<void> {
    await this.dialog.getByRole('textbox', { name: 'Full Name' }).fill(fullName);
    await this.dialog.getByRole('textbox', { name: 'Email' }).fill(email);
    await this.dialog.getByRole('textbox', { name: 'Phone' }).fill(phone);
  }

  get submitButton(): Locator {
    return this.dialog.getByRole('button', { name: /^submit$/i });
  }

  async isModalOpen(): Promise<boolean> {
    return (await this.page.getByRole('textbox', { name: 'Full Name' }).count()) > 0;
  }

  async cancelModal(): Promise<void> {
    await this.page.getByRole('button', { name: /^cancel$/i }).first().click().catch(() => {});
    await this.page.waitForTimeout(300);
  }

  /** Create a branch-admin: pick the branch, fill the admin's details, submit. */
  async addBranchAdmin({ branch, fullName, email, phone }: BranchAdminInput): Promise<void> {
    await this.openAddSelectBranch(branch);
    await this.fillAdminFields(fullName, email, phone);
    await this.submitButton.click();
    await this.page.waitForLoadState('networkidle').catch(() => {});
  }

  /** Open the Edit modal for the row containing `text` (Edit-only row menu). */
  async openEditByText(text: string): Promise<void> {
    await this.rowByText(text).getByRole('button').last().click();
    await this.page.getByRole('menuitem', { name: /edit/i }).click();
  }

  /** Edit a branch-admin's Full Name (dialog has Full Name/Email/Phone + UPDATE). */
  async editAdminName(currentText: string, newFullName: string): Promise<void> {
    await this.openEditByText(currentText);
    const fullName = this.dialog.getByRole('textbox', { name: 'Full Name' });
    await fullName.fill(newFullName);
    // Commit the edit before submitting — clicking Update too soon after fill lets the
    // dialog close on a stale/no-op submit (same race as the Branches edit form).
    await fullName.blur();
    const update = this.dialog.getByRole('button', { name: /^update$/i });
    await expect(update).toBeEnabled();
    await update.click();
    for (let i = 0; i < 3 && (await this.isModalOpen()); i++) {
      await this.page.waitForTimeout(1_000);
      if (await this.isModalOpen()) await update.click().catch(() => {});
    }
    await expect
      .poll(() => this.isModalOpen(), { timeout: 10_000, intervals: [300, 500, 1_000] })
      .toBe(false);
    await this.page.waitForLoadState('networkidle').catch(() => {});
  }
}
