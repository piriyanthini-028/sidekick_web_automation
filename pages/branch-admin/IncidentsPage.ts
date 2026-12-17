import { type Page, type Locator, expect } from '@playwright/test';
import { BaListPage } from './BaListPage';
import { BA_PATHS } from './paths';

/**
 * Incidents (INC-01/02/03) — nav "Incidents" with two tabs:
 *   - On going incidents  (open incidents; can be actioned/closed)
 *   - Incidents history   (resolved/closed archive)
 *
 * Ongoing columns: TYPE, NATURE, PLACE, INVOLVED PERSON, REPORTED BY, RESPONSIBLE.
 */
export class IncidentsPage extends BaListPage {
  constructor(page: Page) {
    super(page, {
      path: BA_PATHS.incidentsOngoing,
      title: /incidents/i,
    });
  }

  readonly historyPath = BA_PATHS.incidentsHistory;

  async gotoHistory(): Promise<void> {
    await this.page.goto(this.historyPath, { waitUntil: 'domcontentloaded' });
  }

  /** Switch via tabs if present (falls back to direct navigation). */
  async openTab(name: RegExp): Promise<void> {
    const tab = this.page.getByRole('tab', { name }).or(this.page.getByRole('link', { name }));
    if (await tab.first().isVisible().catch(() => false)) {
      await tab.first().click();
      await this.page.waitForLoadState('networkidle').catch(() => {});
    }
  }

  async openIncidentActions(rowText: string | RegExp): Promise<void> {
    await this.openRowActions(rowText);
  }

  async expectActionsAvailable(rowText: string | RegExp): Promise<void> {
    await this.openRowActions(rowText);
    await expect(
      this.page.getByRole('menuitem', { name: /assign|close|resolve|action|view/i }).first(),
    ).toBeVisible();
    await this.page.keyboard.press('Escape').catch(() => {});
  }
}
