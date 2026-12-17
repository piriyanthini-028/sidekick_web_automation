import { type Page, type Locator, expect } from '@playwright/test';
import { BA_PATHS } from './paths';

export type BranchCardTitle =
  | 'Incident Management'
  | 'Client & Organization'
  | 'User Management';

/**
 * Branch Admin analytics dashboard (DASH-01).
 *
 * The Branch-Admin landing shows a different set of summary cards from the Sitrek
 * dashboard: Incident Management, Client & Organization and User Management. The
 * card-scoping approach is the same proven pattern as DashboardPage (find the
 * heading, climb to the nearest MUI card ancestor).
 */
export class BranchDashboardPage {
  readonly page: Page;
  readonly path = BA_PATHS.dashboard;

  constructor(page: Page) {
    this.page = page;
  }

  async goto(): Promise<void> {
    await this.page.goto(this.path, { waitUntil: 'domcontentloaded' });
    await this.greeting.waitFor({ state: 'visible' }).catch(() => {});
    await this.page.waitForLoadState('networkidle').catch(() => {});
  }

  get greeting(): Locator {
    return this.page.getByText(/Good (Morning|Afternoon|Evening)/i);
  }

  card(title: BranchCardTitle): Locator {
    return this.page
      .getByRole('heading', { name: title, exact: false })
      .locator(
        'xpath=ancestor::*[contains(@class,"MuiCard-root") or contains(@class,"MuiPaper-root")][1]',
      );
  }

  /** Read the first integer in a stat tile within a card, by the tile's label. */
  async statValue(title: BranchCardTitle, label: string | RegExp): Promise<number> {
    const labelEl = this.card(title).getByText(label).first();
    const tile = labelEl.locator('xpath=..');
    const text = (await tile.innerText()).replace(/[^\d.%-]/g, ' ');
    const m = text.match(/-?\d+/);
    return m ? parseInt(m[0], 10) : NaN;
  }

  async expectAllCardsVisible(): Promise<void> {
    for (const title of [
      'Incident Management',
      'Client & Organization',
      'User Management',
    ] as BranchCardTitle[]) {
      await expect(this.page.getByRole('heading', { name: title, exact: false })).toBeVisible();
    }
  }
}
