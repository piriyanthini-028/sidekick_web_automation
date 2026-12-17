import { type Page, type Locator, expect } from '@playwright/test';
import { BaListPage } from './BaListPage';
import { BA_PATHS } from './paths';

/**
 * Phone Pool (PHN-01/02/03) — "Phone Pool & Release > Phone Pool".
 * Table columns: NUMBER, STATUS (Assigned/Free), CSM, EMPLOYEE ID, ACTIONS.
 * Business rule: a FREE number can be deleted; an ASSIGNED number exposes NO
 * delete action.
 */
export class PhonePoolPage extends BaListPage {
  constructor(page: Page) {
    super(page, {
      path: BA_PATHS.phonePool,
      title: /Phone Pool/i,
      primaryAction: /add numbers?/i,
    });
  }

  private get dialog(): Locator {
    return this.page
      .locator('.MuiModal-root, .MuiDialog-root, [role="dialog"]')
      .filter({ has: this.page.getByRole('button', { name: /save|add|create/i }) })
      .last();
  }

  async openAddForm(): Promise<void> {
    await this.primaryAction.click();
    await this.dialog.getByRole('button', { name: /save|add|create/i }).first().waitFor({ state: 'visible' });
  }

  async addNumber(number: string): Promise<void> {
    await this.openAddForm();
    await this.dialog.getByRole('textbox').first().fill(number);
    await this.dialog.getByRole('button', { name: /save|add|create/i }).first().click();
    await this.page.waitForLoadState('networkidle').catch(() => {});
    await this.page.waitForTimeout(800);
  }

  /** The first data row whose STATUS cell matches `status` (FREE / ASSIGNED). */
  rowByStatus(status: RegExp): Locator {
    return this.rows.filter({ hasText: status }).first();
  }

  /** True if the given row exposes a delete action in its ⋮ menu. */
  async rowHasDeleteAction(row: Locator): Promise<boolean> {
    await this.page.evaluate(() => {
      const el = document.querySelector('.MuiDataGrid-virtualScroller');
      if (el) (el as HTMLElement).scrollLeft = (el as HTMLElement).scrollWidth;
    });
    await this.page.waitForTimeout(200);
    const trigger = row.getByRole('button').last();
    if (!(await trigger.isVisible().catch(() => false))) {
      // No actions affordance at all => no delete.
      return false;
    }
    await trigger.click().catch(() => {});
    const del = this.page.getByRole('menuitem', { name: /delete|remove/i });
    const present = (await del.count()) > 0 && (await del.first().isVisible().catch(() => false));
    await this.page.keyboard.press('Escape').catch(() => {});
    return present;
  }

  async expectFreeRowDeletable(): Promise<void> {
    const free = this.rowByStatus(/\bfree\b/i);
    await expect(free).toBeVisible();
    expect(await this.rowHasDeleteAction(free)).toBe(true);
  }

  async expectAssignedRowNotDeletable(): Promise<void> {
    const assigned = this.rowByStatus(/\bassigned\b/i);
    await expect(assigned).toBeVisible();
    expect(await this.rowHasDeleteAction(assigned)).toBe(false);
  }
}
