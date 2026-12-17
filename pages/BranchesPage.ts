import { type Locator, expect } from '@playwright/test';
import { ListPage } from './ListPage';

/** Branches list — nav "Branches" -> /apps/branches/branch/. */
export class BranchesPage extends ListPage {
  readonly path = '/apps/branches/branch/';
  readonly title = /Branches/i;

  /** The data row whose Branch Name cell contains `name`. */
  rowByName(name: string): Locator {
    return this.rows.filter({ hasText: name }).first();
  }

  /** The branch name shown in the first data row (the Branch Name column is the first cell).
   *  Use this to exercise read-only search against existing data, sidestepping the
   *  eventually-consistent index lag of a just-created branch under full-suite load. */
  async firstBranchName(): Promise<string> {
    await this.goto();
    await this.expectLoaded();
    await this.page.waitForLoadState('networkidle').catch(() => {});
    await this.page.waitForTimeout(600);
    const cells = await this.rows.first().getByRole('cell').allInnerTexts();
    return (cells[0] || '').trim();
  }

  get submitButton(): Locator {
    return this.page.getByRole('button', { name: /^submit$/i });
  }

  get branchNameInput(): Locator {
    return this.page.getByRole('textbox', { name: 'Branch Name' });
  }

  get addressInput(): Locator {
    return this.page.getByRole('textbox', { name: 'Address' });
  }

  /** Open the Add dialog and fill it, without submitting. */
  async openAddForm(name: string, address: string): Promise<void> {
    await this.addButton.click();
    await this.branchNameInput.fill(name);
    await this.addressInput.fill(address);
  }

  /** Create a branch via the "ADD BRANCH" dialog (Branch Name + Address). */
  async addBranch(name: string, address: string): Promise<void> {
    await this.openAddForm(name, address);
    await this.submitButton.click();
    await this.page.waitForLoadState('networkidle').catch(() => {});
  }

  /** True while the Add/Edit dialog (with its Branch Name field) is on screen. */
  async isFormOpen(): Promise<boolean> {
    return (await this.branchNameInput.count()) > 0;
  }

  async cancelForm(): Promise<void> {
    await this.page.getByRole('button', { name: /^cancel$/i }).first().click().catch(() => {});
    await this.page.waitForTimeout(300);
  }

  /** Open the Edit dialog for the branch whose row contains `name`. */
  async openEditByName(name: string): Promise<void> {
    await this.rowByName(name).getByRole('button').last().click();
    await this.page.getByRole('menuitem', { name: /edit/i }).click();
  }

  /** Edit a branch (dialog has Branch Name + Address + UPDATE). */
  async editBranch(name: string, newName: string, newAddress: string): Promise<void> {
    await this.openEditByName(name);
    await this.branchNameInput.fill(newName);
    await this.addressInput.fill(newAddress);
    // Commit the edits (blur) and let the form register them before submitting — clicking
    // Update too soon after fill lets the dialog close on a stale/no-op submit.
    await this.addressInput.blur();
    const update = this.page.getByRole('button', { name: /^update$/i });
    await expect(update).toBeEnabled();
    await update.click();
    // The update is accepted only once the dialog actually closes; retry the click if the
    // first submit was swallowed while the form was still settling.
    for (let i = 0; i < 3 && (await this.isFormOpen()); i++) {
      await this.page.waitForTimeout(1_000);
      if (await this.isFormOpen()) await update.click().catch(() => {});
    }
    await expect
      .poll(() => this.isFormOpen(), { timeout: 10_000, intervals: [300, 500, 1_000] })
      .toBe(false);
    await this.page.waitForLoadState('networkidle').catch(() => {});
  }
}
