import { type Page, type Locator, expect } from '@playwright/test';

/**
 * Left sidebar navigation.
 *
 * Verified against the live app: the sidebar is a MUI list rendered WITHOUT a
 * <nav>/role="navigation" container, so entries are matched by ARIA role on the
 * page. Leaf entries are role="link" (Dashboards, Customer Admin, …); expandable
 * groups are role="button" (Branch Management, Security Management, Payment &
 * Invoices, Events, Users, Roles & Permissions). The active entry carries an
 * `active` class. Collapsing is a mini-variant: labels are clipped to ~0 width
 * rather than removed from the DOM.
 */
export class SidebarNav {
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

  /** The mini-variant collapse/expand toggle: the unnamed icon button at the top. */
  get collapseToggle(): Locator {
    // The toggle is the first accessible button on the page (an unnamed icon button
    // at the top of the sidebar). getByRole ignores the a11y-hidden mobile hamburger.
    return this.page.getByRole('button').first();
  }

  async expectVisible(): Promise<void> {
    await expect(this.item(/Dashboards/i)).toBeVisible();
  }

  async toggleCollapse(): Promise<void> {
    await this.collapseToggle.click();
  }

  /** Rendered width of an entry's label, used to detect the collapsed mini state. */
  async labelWidth(name: string | RegExp): Promise<number> {
    const box = await this.item(name).boundingBox();
    return box?.width ?? 0;
  }

  /** Click a leaf item and wait for navigation. */
  async navigateTo(name: string | RegExp): Promise<void> {
    await this.item(name).click();
  }

  /** Expand a group that has a submenu (e.g. "Branch Management"). */
  async expandGroup(name: string | RegExp): Promise<void> {
    await this.item(name).click();
  }

  async expectActive(name: string | RegExp): Promise<void> {
    await expect(this.item(name)).toHaveClass(/active|selected|Mui-selected/i);
  }
}
