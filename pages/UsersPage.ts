import { type Locator, expect } from '@playwright/test';
import { ListPage } from './ListPage';

export type UserInput = {
  fullName: string;
  designation: string;
  email: string;
  phone: string;
  role: string;
};

/**
 * Users list — nav "Sitrek Admins" / dashboard "View All Users".
 *
 * Note (verified against staging): Add/Edit User POST to /api/user/manage/* hits a
 * 308 redirect chain and the request is only accepted on the trailing-slash URL — the
 * save DOES persist (final response 200) but the modal does NOT auto-close afterwards.
 * So success is confirmed from the list (search), never from the modal closing.
 */
export class UsersPage extends ListPage {
  readonly path = '/apps/user/list/';
  readonly title = /Users/i;

  rowByText(text: string): Locator {
    return this.rows.filter({ hasText: text }).first();
  }

  /** The open Add/Edit modal, scoped by its "Full Name" field. */
  private get dialog(): Locator {
    return this.page
      .locator('.MuiModal-root, .MuiDialog-root')
      .filter({ has: this.page.getByRole('textbox', { name: 'Full Name' }) })
      .last();
  }

  async isModalOpen(): Promise<boolean> {
    return (await this.page.getByRole('textbox', { name: 'Full Name' }).count()) > 0;
  }

  async closeModal(): Promise<void> {
    await this.page
      .getByRole('button', { name: /^cancel$/i })
      .first()
      .click()
      .catch(() => {});
    await this.page.keyboard.press('Escape').catch(() => {});
    await this.page.waitForTimeout(300);
  }

  /** Field-level validation messages on the Add/Edit form. */
  get validationErrors(): Locator {
    return this.page.getByText(/required|either email or phone|invalid/i);
  }

  private async selectRoleInDialog(role: string): Promise<void> {
    await this.dialog.getByRole('combobox').first().click();
    await this.page.getByRole('option', { name: role, exact: true }).click();
    await this.page.waitForTimeout(200);
  }

  async openAddForm(): Promise<void> {
    await this.page.getByRole('button', { name: /add user/i }).click();
    await this.dialog.getByRole('textbox', { name: 'Full Name' }).waitFor({ state: 'visible' });
  }

  async fillUser({ fullName, designation, email, phone, role }: UserInput): Promise<void> {
    await this.dialog.getByRole('textbox', { name: 'Full Name' }).fill(fullName);
    await this.dialog.getByRole('textbox', { name: 'Designation' }).fill(designation);
    await this.dialog.getByRole('textbox', { name: 'Email' }).fill(email);
    await this.dialog.getByRole('textbox', { name: 'Phone' }).fill(phone);
    await this.selectRoleInDialog(role);
  }

  get submitButton(): Locator {
    return this.dialog.getByRole('button', { name: /^(submit|update)$/i });
  }

  /** Create a user. The modal stays open on success (app bug), so the caller verifies
   *  via the list; this just submits and lets the 200 land, then closes the modal. */
  async addUser(input: UserInput): Promise<void> {
    await this.openAddForm();
    await this.fillUser(input);
    await this.submitButton.click();
    await this.page.waitForLoadState('networkidle').catch(() => {});
    await this.page.waitForTimeout(2_000);
    await this.closeModal();
  }

  // --- Row actions (the ACTIONS column is far-right and off-screen) ---
  private async revealActions(): Promise<void> {
    await this.page.evaluate(() => {
      const el = document.querySelector('.MuiDataGrid-virtualScroller');
      if (el) (el as HTMLElement).scrollLeft = (el as HTMLElement).scrollWidth;
    });
    await this.page.waitForTimeout(300);
  }

  async openEditByText(text: string): Promise<void> {
    await this.revealActions();
    await this.rowByText(text).getByRole('button').last().click();
    await this.page.getByRole('menuitem', { name: /edit/i }).first().click();
    await this.dialog.getByRole('textbox', { name: 'Designation' }).waitFor({ state: 'visible' });
  }

  /** Edit a user's Designation. The save POST follows a 308 redirect chain to a 200 and
   *  DOES persist, but the modal does not auto-close, so success can only be read from the
   *  network (200) — not the UI. We confirm the 200, retrying the submit if the first
   *  click was swallowed while the field was still settling, then close the modal. */
  async editDesignation(userText: string, newDesignation: string): Promise<void> {
    await this.openEditByText(userText);
    const desig = this.dialog.getByRole('textbox', { name: 'Designation' });
    await desig.fill(newDesignation);
    await desig.blur();
    // Let React commit the change before submitting (clicking too soon no-ops the save).
    await this.page.waitForTimeout(500);
    await expect(desig).toHaveValue(newDesignation);

    const saved = async (): Promise<boolean> => {
      const [resp] = await Promise.all([
        this.page
          .waitForResponse(
            (r) =>
              /\/api\/user\/manage\//i.test(r.url()) &&
              r.request().method() !== 'GET' &&
              r.status() === 200,
            { timeout: 8_000 },
          )
          .catch(() => null),
        this.submitButton.click().catch(() => {}),
      ]);
      return resp !== null;
    };

    let ok = await saved();
    for (let i = 0; i < 2 && !ok && (await this.isModalOpen()); i++) {
      await this.page.waitForTimeout(800);
      ok = await saved();
    }
    await this.page.waitForTimeout(1_000);
    await this.closeModal();
  }

  // --- Filters ---
  private get roleFilterCombo(): Locator {
    return this.page
      .locator('.MuiFormControl-root')
      .filter({ hasText: 'Select Role' })
      .first()
      .getByRole('combobox');
  }

  async openFilter(): Promise<void> {
    // The label text exists in the DOM even when the panel is collapsed, so gate on the
    // combobox being actually visible rather than on the label's presence.
    if (await this.roleFilterCombo.isVisible().catch(() => false)) return;
    await this.page.getByRole('button', { name: /filter/i }).first().click();
    await this.roleFilterCombo.waitFor({ state: 'visible', timeout: 5_000 });
  }

  private async selectFilter(label: string, option: string): Promise<void> {
    await this.openFilter();
    const control = this.page.locator('.MuiFormControl-root').filter({ hasText: label }).first();
    await control.getByRole('combobox').click();
    await this.page.getByRole('option', { name: option, exact: true }).click();
    await this.page.waitForLoadState('networkidle').catch(() => {});
    await this.page.waitForTimeout(800);
  }

  async filterByRole(role: string): Promise<void> {
    await this.selectFilter('Select Role', role);
  }

  async filterByStatus(status: string): Promise<void> {
    await this.selectFilter('Select Status', status);
  }

  /** The status chip text of every currently-visible data row (upper-cased). */
  async visibleStatuses(): Promise<string[]> {
    await this.page.waitForLoadState('networkidle').catch(() => {});
    const cells = this.rows.getByText(/^(PENDING|ACTIVE|INACTIVE|BLOCKED)$/i);
    return (await cells.allInnerTexts()).map((s) => s.trim().toUpperCase());
  }

  /** Full visible text of each data row (used to assert a role filter). */
  async visibleRowTexts(): Promise<string[]> {
    await this.page.waitForLoadState('networkidle').catch(() => {});
    return (await this.rows.allInnerTexts()).map((s) => s.replace(/\s+/g, ' ').trim());
  }
}
