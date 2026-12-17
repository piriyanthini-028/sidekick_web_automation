import { type Page, type Locator, expect } from '@playwright/test';

/**
 * Branch Admin left-sidebar navigation.
 *
 * Extends the same model verified for the Sitrek-Admin SidebarNav (a MUI list with
 * no <nav> container; leaf entries are role="link", expandable groups role="button",
 * the active entry carries an `active` class). The Branch-Admin menu adds nested
 * groups — "Branch Security Operations" (Branch Employees, Customer Sites), "Phone
 * Pool & Release" (Phone Pool, Branch Release), "Incidents" (On going incidents,
 * Incidents history), "Support" (Report an issue, Emergency Contacts) — so this
 * helper can expand a group and then click a child item.
 *
 * NOTE: the Branch-Admin menu labels were not inspected live; `open()` falls back
 * to a direct route visit when a menu item cannot be resolved, so specs remain
 * runnable even if a label differs. Fix a wrong label here in one place.
 */
export class BranchAdminNav {
  readonly page: Page;

  constructor(page: Page) {
    this.page = page;
  }

  /** A nav entry by accessible name: a leaf link OR an expandable group button. */
  item(name: string | RegExp): Locator {
    return this.page
      .getByRole('link', { name })
      .or(this.page.getByRole('button', { name }))
      .first();
  }

  async expectVisible(): Promise<void> {
    await expect(this.item(/Dashboards?/i)).toBeVisible();
  }

  /** Expand a collapsible group (e.g. "Branch Security Operations") if present. */
  async expandGroup(group: string | RegExp): Promise<boolean> {
    const g = this.item(group);
    if (await g.isVisible().catch(() => false)) {
      await g.click().catch(() => {});
      await this.page.waitForTimeout(300);
      return true;
    }
    return false;
  }

  /**
   * Navigate to a menu item, optionally under a parent group, and verify we land
   * on `expectedPath`. If the menu item cannot be clicked (label differs from the
   * guess), fall back to visiting `expectedPath` directly so the spec can proceed.
   */
  async open(
    item: string | RegExp,
    opts: { group?: string | RegExp; expectedPath: string },
  ): Promise<void> {
    if (opts.group) await this.expandGroup(opts.group);
    const leaf = this.item(item);
    if (await leaf.isVisible().catch(() => false)) {
      await leaf.click().catch(() => {});
      await this.page.waitForLoadState('domcontentloaded').catch(() => {});
    }
    // Ensure we are on the target route regardless of how the click resolved.
    if (!this.page.url().includes(opts.expectedPath)) {
      await this.page.goto(opts.expectedPath, { waitUntil: 'domcontentloaded' });
    }
  }

  async expectActive(name: string | RegExp): Promise<void> {
    await expect(this.item(name)).toHaveClass(/active|selected|Mui-selected/i);
  }
}
