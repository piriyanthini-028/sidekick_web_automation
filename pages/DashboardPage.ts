import { type Page, type Locator, expect } from '@playwright/test';
import { firstInt, parsePercent } from '../utils/helpers';

export type CardTitle =
  | 'Client & Organization'
  | 'Branch Management'
  | 'User Management'
  | 'Invoice Management';

/**
 * Analytics Dashboard page object (the /dashboards/analytics/ landing page).
 *
 * This page WAS inspected directly, so locators lean on the visible labels and
 * card headings seen in the real UI. Stat values are read by scoping to a card
 * then parsing the labelled tile — robust to minor markup changes. If the dev
 * team adds data-testid attributes, swap the getters here (single source).
 */
export class DashboardPage {
  readonly page: Page;
  readonly path = process.env.SIDEKICK_DASHBOARD_PATH ?? '/dashboards/analytics/';

  constructor(page: Page) {
    this.page = page;
  }

  async goto(): Promise<void> {
    await this.page.goto(this.path, { waitUntil: 'domcontentloaded' });
    await this.greeting.waitFor({ state: 'visible' });
    // The KPI cards load their data asynchronously (captions, badges and stats
    // briefly show placeholder values first). Wait for the network to settle so
    // assertions read the final figures, not a mid-render transient.
    await this.page.waitForLoadState('networkidle').catch(() => {});
  }

  // --- Global dashboard elements ---
  get greeting(): Locator {
    return this.page.getByText(/Good (Morning|Afternoon|Evening)/i);
  }

  get footerVersion(): Locator {
    return this.page.getByText(/Version\s+\d+\.\d+\.\d+/i);
  }

  get footerCopyright(): Locator {
    return this.page.getByText(/Developed by Pandyt/i);
  }

  /**
   * Returns the card container for a given title. Each card title is an H6
   * heading inside a MUI card (.MuiCard-root / .MuiPaper-root); we climb to the
   * nearest such ancestor so the scope is exactly ONE card (not the grid that
   * holds all four).
   */
  card(title: CardTitle): Locator {
    return this.page
      .getByRole('heading', { name: title, exact: false })
      .locator('xpath=ancestor::*[contains(@class,"MuiCard-root") or contains(@class,"MuiPaper-root")][1]');
  }

  /** The caption line under a card title, e.g. "4 registered clients". */
  caption(title: CardTitle): Locator {
    return this.card(title).getByText(
      /registered clients|branches\s*•|System wide user statistics|total invoices\s*•/i,
    );
  }

  /** Read a numeric stat tile within a card by its label (e.g. "Total Clients"). */
  async statValue(title: CardTitle, label: string): Promise<number> {
    const labelEl = this.card(title).getByText(label, { exact: true }).first();
    const tile = labelEl.locator('xpath=..');
    const text = (await tile.innerText()).replace(label, '');
    return firstInt(text);
  }

  /** Read a percentage stat within a card by its label (e.g. "Active Client Rate"). */
  async statPercent(title: CardTitle, label: string): Promise<number> {
    const labelEl = this.card(title).getByText(label, { exact: true }).first();
    const tile = labelEl.locator('xpath=..');
    const text = await tile.innerText();
    return parsePercent(text);
  }

  /** Progress-bar fill width (%) for a card's rate bar, read from style/aria. */
  async progressBarPercent(title: CardTitle): Promise<number> {
    const bar = this.card(title)
      .locator('[role="progressbar"], [class*="progress"] [class*="fill"], [style*="width"]')
      .first();
    const aria = await bar.getAttribute('aria-valuenow').catch(() => null);
    if (aria) return parseFloat(aria);
    const style = (await bar.getAttribute('style').catch(() => '')) ?? '';
    return parsePercent(style);
  }

  // --- Client & Organization ---
  get clientStatusChips(): Locator {
    return this.card('Client & Organization').getByText(/ACTIVE:|BLOCKED:|INACTIVE:/i);
  }

  clientCountBadges(): Locator {
    return this.card('Client & Organization').getByText(/\d+\s+CLIENTS?/i);
  }

  // --- Branch Management ---
  get viewAllBranchesButton(): Locator {
    return this.page.getByRole('button', { name: /View All Branches/i });
  }

  assignedBadges(): Locator {
    // Case-sensitive so the uppercase "ASSIGNED" badges don't also match the
    // "Assigned" stat label in the same card.
    return this.card('Branch Management').getByText(/^ASSIGNED$/);
  }

  pendingBadges(): Locator {
    return this.card('Branch Management').getByText(/\bPENDING\b|No admin assigned/i);
  }

  // --- User Management ---
  get viewAllUsersButton(): Locator {
    return this.page.getByRole('button', { name: /View All Users/i });
  }

  get recentUsersTrigger(): Locator {
    return this.card('User Management').getByText(/Hover to view recent users/i);
  }

  get recentUsersTooltip(): Locator {
    // The popover shown on hover is a role="tooltip" ("Recent Users: …"). Matching
    // by text would wrongly hit the permanent trigger ("Hover to view recent users").
    return this.page.getByRole('tooltip');
  }

  async hoverRecentUsers(): Promise<void> {
    await this.recentUsersTrigger.hover();
  }

  // --- Invoice Management ---
  get invoiceEmptyState(): Locator {
    return this.card('Invoice Management').getByText(/No invoice data available/i);
  }

  // --- Assertions ---
  async expectAllCardsVisible(): Promise<void> {
    for (const title of [
      'Client & Organization',
      'Branch Management',
      'User Management',
      'Invoice Management',
    ] as CardTitle[]) {
      await expect(
        this.page.getByRole('heading', { name: title, exact: false }),
      ).toBeVisible();
    }
  }
}
