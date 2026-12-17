import { type Locator, expect } from '@playwright/test';
import { ListPage } from './ListPage';

export type EventInput = {
  title: string;
  organizedBy: string;
  venue: string;
  description: string;
  /** datetime-local value, e.g. "2027-01-20T09:00" */
  start: string;
  /** datetime-local value, e.g. "2027-01-20T17:00" */
  end: string;
  status?: 'DRAFT' | 'ACTIVE' | 'COMPLETED' | 'CANCELLED';
};

/**
 * Events Management — nav "Events" -> /apps/events/.
 * Grid columns: TITLE, START, END, ORGANIZED BY, VENUE, STATUS.
 * Add Event opens a modal with Title, Organized By, Start/End Date Time
 * (datetime-local), Venue, Status (default DRAFT), Description and a file upload.
 */
export class EventsPage extends ListPage {
  readonly path = '/apps/events/';
  readonly title = /Events/i;

  async expectLoaded(): Promise<void> {
    await expect(this.notFound).toHaveCount(0);
    await expect(this.grid).toBeVisible();
    await expect(this.addEventButton).toBeVisible();
  }

  get addEventButton(): Locator {
    return this.page.getByRole('button', { name: /add event/i });
  }

  get createButton(): Locator {
    return this.page.getByRole('button', { name: /create event/i });
  }

  /** The open Add/Edit modal, identified by its datetime-local fields. */
  get modal(): Locator {
    return this.page
      .locator('.MuiModal-root, .MuiDialog-root, [role="dialog"]')
      .filter({ has: this.page.locator('input[type="datetime-local"]') })
      .last();
  }

  rowByTitle(title: string): Locator {
    return this.rows.filter({ hasText: title }).first();
  }

  /** Create an event. Status defaults to DRAFT unless provided. */
  async addEvent(input: EventInput): Promise<void> {
    await this.addEventButton.click();
    const m = this.modal;
    await m.getByLabel(/^Title/).fill(input.title);
    await m.getByLabel(/^Organized By/).fill(input.organizedBy);
    await m.getByLabel(/^Venue/).fill(input.venue);
    await m.getByLabel(/^Description/).fill(input.description);
    await m.locator('input[type="datetime-local"]').nth(0).fill(input.start);
    await m.locator('input[type="datetime-local"]').nth(1).fill(input.end);
    if (input.status) {
      await m.getByRole('combobox').first().click();
      await this.page.getByRole('option', { name: input.status, exact: true }).click();
    }
    await this.createButton.click();
    await this.page.waitForLoadState('networkidle').catch(() => {});
  }

  /** Open the Add modal and fill nothing (for the empty-submit invariant). */
  async openAdd(): Promise<void> {
    await this.addEventButton.click();
    await expect(this.modal).toBeVisible();
  }

  async isModalOpen(): Promise<boolean> {
    return (await this.page.getByRole('button', { name: /create event|update event/i }).count()) > 0;
  }

  // --- Filtering & search ---
  get filterIcon(): Locator {
    return this.page.getByRole('button', { name: /filter/i }).first();
  }

  /** Filter the list by a status via the Filter panel. */
  async filterByStatus(status: string): Promise<void> {
    await this.filterIcon.click();
    await this.page.getByRole('combobox').first().click();
    await this.page.getByRole('option', { name: status, exact: true }).click();
    await this.page.getByRole('button', { name: /apply/i }).click();
    // The filter is applied client-side (no request), so networkidle returns at once —
    // give the grid a moment to re-render the filtered rows.
    await this.page.waitForTimeout(800);
  }

  async clearFilter(): Promise<void> {
    await this.page.getByRole('button', { name: /clear/i }).first().click();
    await this.page.waitForTimeout(500);
  }

  /** The STATUS cell texts visible on the current page. */
  async statuses(): Promise<string[]> {
    await this.page.waitForLoadState('networkidle').catch(() => {});
    const rows = await this.rows.all();
    const out: string[] = [];
    for (const r of rows) {
      const t = await r.innerText();
      const m = t.match(/\b(DRAFT|ACTIVE|COMPLETED|CANCELLED)\b/);
      if (m) out.push(m[1]);
    }
    return out;
  }
}
