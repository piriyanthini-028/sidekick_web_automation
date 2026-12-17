import { type Page, type Locator, expect } from '@playwright/test';
import { BaListPage } from './BaListPage';
import { BA_PATHS } from './paths';

export type EmployeeInput = {
  /** Designation is a dropdown (e.g. CSM / Secretary) — selected, not typed. */
  designation?: string;
  branchNumber: string;
  employeeId: string; // e.g. SK10234
  pin: string; // required 6-digit initial PIN
};

/**
 * Branch Employees (EMP-01..04) — "Branch Security Operations > Branch Employees".
 * Table columns: NAME, EMPLOYEE ID / USERNAME, PHONE, ROLE, STATUS, ACTIONS.
 * Add Employee generates a one-time 6-digit PIN (must be changed on first login).
 */
export class BranchEmployeesPage extends BaListPage {
  constructor(page: Page) {
    super(page, {
      path: BA_PATHS.employees,
      title: /Branch Employees|Employees/i,
      primaryAction: /add employee/i,
    });
  }

  private get dialog(): Locator {
    return this.page
      .locator('.MuiModal-root, .MuiDialog-root, [role="dialog"]')
      .filter({ has: this.page.getByRole('button', { name: /create|save|add/i }) })
      .last();
  }

  get createButton(): Locator {
    return this.dialog.getByRole('button', { name: /^(create|save|add)$/i }).first();
  }

  get validationErrors(): Locator {
    return this.page.getByText(/required|invalid|format|SK\d/i);
  }

  /** The one-time generated PIN panel shown after a successful create. */
  get generatedPin(): Locator {
    return this.page.getByText(/\b\d{6}\b/).first();
  }

  async openAddForm(): Promise<void> {
    await this.primaryAction.click();
    await this.createButton.waitFor({ state: 'visible' });
  }

  async isModalOpen(): Promise<boolean> {
    return (await this.page.getByRole('button', { name: /^(create|save|add)$/i }).count()) > 0;
  }

  async cancelModal(): Promise<void> {
    await this.page.getByRole('button', { name: /^cancel$/i }).first().click().catch(() => {});
    await this.page.keyboard.press('Escape').catch(() => {});
    await this.page.waitForTimeout(300);
  }

  /** Fill the two editable TEXT fields by index: 0 = Branch Number, 1 = Employee ID.
   *  (The third textbox is the PIN, which the form AUTO-GENERATES — don't overwrite it.
   *  Designation is a dropdown that already defaults to a value.) */
  async fillEmployee(input: Partial<EmployeeInput>): Promise<void> {
    const tb = this.dialog.getByRole('textbox');
    if (input.branchNumber !== undefined) await tb.nth(0).fill(input.branchNumber).catch(() => {});
    if (input.employeeId !== undefined) await tb.nth(1).fill(input.employeeId).catch(() => {});
  }

  /** Select a value in the phone-number combobox — the one required dropdown that starts
   *  EMPTY (Designation already defaults to e.g. "CSM"). Picks the first available number.
   *  Then makes sure no option listbox is left open (it would cover the Create button). */
  private async selectPhoneNumber(): Promise<void> {
    const combos = this.dialog.getByRole('combobox');
    const n = await combos.count();
    for (let i = 0; i < n; i++) {
      const current = (await combos.nth(i).innerText().catch(() => '')).replace(/​/g, '').trim();
      if (current) continue; // already has a value (e.g. Designation) — skip
      await combos.nth(i).click().catch(() => {});
      await this.page.waitForTimeout(500);
      const opts = this.page.getByRole('option');
      await opts.first().waitFor({ state: 'visible', timeout: 5_000 }).catch(() => {});
      for (let j = 0; j < (await opts.count()); j++) {
        const label = (await opts.nth(j).innerText()).trim();
        if (label && !/^(none|select)/i.test(label)) {
          await opts.nth(j).click();
          break;
        }
      }
      await this.page.waitForTimeout(300);
      // The phone picker can be a multi-select whose listbox stays open and covers the
      // Create button — press Escape to close just the dropdown (not the dialog).
      if (await this.page.locator('[role="listbox"]').count()) {
        await this.page.keyboard.press('Escape').catch(() => {});
        await this.page.waitForTimeout(300);
      }
    }
    await this.page.locator('[role="listbox"]').waitFor({ state: 'detached', timeout: 3_000 }).catch(() => {});
  }

  /** Create an employee end-to-end. The form auto-generates a 6-digit PIN; this returns
   *  that PIN (read from the PIN field) and whether the modal closed (success). */
  async createEmployee(
    input?: Partial<EmployeeInput>,
  ): Promise<{ pin: string; closed: boolean }> {
    await this.openAddForm();
    // Capture the auto-generated PIN shown in the third textbox (set before submit).
    const pinField = this.dialog.getByRole('textbox').nth(2);
    const pin = ((await pinField.inputValue().catch(() => '')) || '').match(/\d{6}/)?.[0] ?? '';

    let closed = false;
    // The phone-number dropdown is flaky to commit; retry the whole fill+submit until the
    // modal actually closes (the only reliable success signal — the PIN is pre-generated).
    for (let attempt = 0; attempt < 4 && !closed; attempt++) {
      await this.selectPhoneNumber();
      await this.fillEmployee({
        branchNumber: input?.branchNumber ?? '1',
        employeeId: input?.employeeId ?? `SK${String(Date.now()).slice(-5)}${attempt}`,
      });
      await this.createButton.scrollIntoViewIfNeeded().catch(() => {});
      await this.createButton.click({ timeout: 8_000 }).catch(async () => {
        await this.createButton.click({ force: true }).catch(() => {});
      });
      await this.page.waitForLoadState('networkidle').catch(() => {});
      await this.page.waitForTimeout(1_500);
      closed = !(await this.isModalOpen());
    }
    return { pin, closed };
  }

  async expectRowActions(text: string | RegExp): Promise<void> {
    await this.openRowActions(text);
    await expect(
      this.page.getByRole('menuitem', { name: /edit|activate|deactivate|view/i }).first(),
    ).toBeVisible();
    await this.page.keyboard.press('Escape').catch(() => {});
  }
}
