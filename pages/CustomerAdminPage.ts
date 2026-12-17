import { type Locator, expect } from '@playwright/test';
import { ListPage } from './ListPage';

export type ClientStatus = 'Pending' | 'Active' | 'Inactive' | 'Blocked';

export type ClientInput = {
  org: string;
  address: string;
  locationName: string;
  contactName: string;
  email: string;
  phone: string;
  /** Attach the first real Branch Admin (not "None") in the dropdown. */
  attachBranchAdmin?: boolean;
};

/** Customer Admin / Clients list. Nav "Customer Admin" -> /apps/client/list/. */
export class CustomerAdminPage extends ListPage {
  readonly path = '/apps/client/list/';
  readonly title = /Clients/i;

  /** The data row whose Business Name cell contains `name`. */
  rowByName(name: string): Locator {
    return this.rows.filter({ hasText: name }).first();
  }

  // ---------------------------------------------------------------------------
  // Add Client (ADM_004 / ADM_006)
  // ---------------------------------------------------------------------------

  /** The open Add Client modal, scoped by its SUBMIT button. Its text inputs are, in
   *  order: 0 Organization, 1 Address, 2 Location Name, 3 Location Code, 4 Latitude,
   *  5 Longitude, 6 Contact Name, 7 Email, 8 Phone. Branch Admin is the combobox. */
  private get dialog(): Locator {
    return this.page
      .locator('.MuiModal-root, .MuiDialog-root')
      .filter({ has: this.page.getByRole('button', { name: /^submit$/i }) })
      .last();
  }

  get submitButton(): Locator {
    return this.dialog.getByRole('button', { name: /^submit$/i });
  }

  get validationErrors(): Locator {
    return this.page.getByText(/required|invalid|is a required field/i);
  }

  async openAddForm(): Promise<void> {
    await this.page.getByRole('button', { name: /add client/i }).click();
    await this.dialog.getByRole('button', { name: /^submit$/i }).waitFor({ state: 'visible' });
  }

  async isModalOpen(): Promise<boolean> {
    return (await this.page.getByRole('button', { name: /^submit$/i }).count()) > 0;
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

  /** Fill the Add Client form; returns the Branch Admin label attached (or ''). */
  async fillClient(input: ClientInput): Promise<string> {
    const tb = this.dialog.getByRole('textbox');
    await tb.nth(0).fill(input.org);
    await tb.nth(1).fill(input.address);
    await tb.nth(2).fill(input.locationName);
    await tb.nth(6).fill(input.contactName);
    await tb.nth(7).fill(input.email);
    await tb.nth(8).fill(input.phone);
    return input.attachBranchAdmin ? this.selectFirstBranchAdmin() : '';
  }

  /** Open the Branch Admin dropdown and select the first real option (not "None").
   *  Returns the chosen label, or '' if only "None" is available. */
  async selectFirstBranchAdmin(): Promise<string> {
    await this.dialog.getByRole('combobox').first().click();
    await this.page.waitForTimeout(300);
    const opts = this.page.getByRole('option');
    const count = await opts.count();
    for (let i = 0; i < count; i++) {
      const label = (await opts.nth(i).innerText()).trim();
      if (label && !/^none$/i.test(label)) {
        await opts.nth(i).click();
        await this.page.waitForTimeout(200);
        return label;
      }
    }
    await this.page.keyboard.press('Escape');
    return '';
  }

  /** Create a client via the Add Client modal (modal closes on success).
   *  Returns the Branch Admin label attached (or ''). */
  async createClient(input: ClientInput): Promise<string> {
    await this.openAddForm();
    const attached = await this.fillClient(input);
    await this.submitButton.click();
    await this.page.waitForLoadState('networkidle').catch(() => {});
    await this.page.waitForTimeout(1_500);
    return attached;
  }

  /** The status chip text (ACTIVE / BLOCKED / …) shown in a client's row. After a status
   *  mutation the grid blanks and reloads (and can briefly drop the row), so reload-and-wait
   *  until the row is back, returning '' if it cannot be found (callers poll on the value). */
  async statusOf(name: string): Promise<string> {
    for (let attempt = 0; attempt < 3; attempt++) {
      await this.page.waitForLoadState('networkidle').catch(() => {});
      const row = this.rowByName(name);
      if (await row.count()) {
        const cell = row.getByText(/^(ACTIVE|BLOCKED|INACTIVE|PENDING)$/i).first();
        if (await cell.count()) return (await cell.innerText()).trim().toUpperCase();
      }
      if (attempt < 2) {
        await this.goto();
        await this.expectLoaded();
        await this.page.waitForLoadState('networkidle').catch(() => {});
        await this.page.waitForTimeout(800);
      }
    }
    return '';
  }

  /** Open a client's Edit dialog via its row ⋮ menu. The grid is wider than the viewport,
   *  so the ⋮ button is attached but sits off-screen at x≈1735 (viewport 1280): a normal or
   *  forced click can't reach a button beyond the viewport, so dispatch a native click on it.
   *  The menu that opens is a portal rendered within the viewport. After a status mutation the
   *  list can briefly re-render and drop the row from the current page, so retry (reloading
   *  between attempts) until the row's ⋮ resolves and the Edit menu opens. */
  async openEdit(name: string): Promise<void> {
    const editItem = this.page.getByRole('menuitem', { name: /edit/i }).first();
    for (let attempt = 0; attempt < 3; attempt++) {
      const button = this.rowByName(name).getByRole('button').last();
      try {
        await button.waitFor({ state: 'attached', timeout: 6_000 });
        await button.evaluate((el: HTMLElement) => el.click());
        await editItem.waitFor({ state: 'visible', timeout: 3_000 });
        await editItem.click();
        await expect(this.page.getByRole('button', { name: /update/i })).toBeVisible();
        return;
      } catch {
        if (attempt === 2) throw new Error(`openEdit: could not open Edit for "${name}"`);
        await this.page.keyboard.press('Escape').catch(() => {});
        await this.goto();
        await this.expectLoaded();
        await this.page.waitForLoadState('networkidle').catch(() => {});
        await this.page.waitForTimeout(800);
      }
    }
  }

  /** Set the Status field in the open Edit dialog and submit. */
  async submitStatus(status: ClientStatus): Promise<void> {
    // The Status field is the MUI Select currently showing the status value.
    await this.page
      .getByRole('combobox')
      .filter({ hasText: /active|blocked|inactive|pending/i })
      .first()
      .click();
    await this.page.getByRole('option', { name: status, exact: true }).click();
    // Let the selection register before submitting — clicking Update too soon can no-op.
    await this.page.waitForTimeout(400);
    const update = this.page.getByRole('button', { name: /update/i });
    await expect(update).toBeEnabled();
    await update.click();
    await this.page.waitForLoadState('networkidle').catch(() => {});
    await this.page.waitForTimeout(1_000);
  }

  /** Change a client's status end-to-end (open Edit, set status, submit). */
  async setClientStatus(name: string, status: ClientStatus): Promise<void> {
    await this.openEdit(name);
    await this.submitStatus(status);
  }
}
