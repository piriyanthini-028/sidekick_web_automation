import { type Page, type Locator, expect } from '@playwright/test';
import { firstInt } from '../utils/helpers';

/**
 * Event Check-In Dashboard — nav "Events" > Check-In -> /apps/events/checkin/.
 * Summary tiles (Total, Registered, Checked In, Checked Out, Cancelled), a
 * participants grid, event + session selectors, Open Scanner and Refresh.
 * No data loads until an event is selected; the session list depends on the event.
 */
export class EventCheckInPage {
  readonly page: Page;
  readonly path = '/apps/events/checkin/';

  constructor(page: Page) {
    this.page = page;
  }

  async goto(): Promise<void> {
    await this.page.goto(this.path, { waitUntil: 'domcontentloaded' });
    await this.page.waitForLoadState('networkidle').catch(() => {});
  }

  get grid(): Locator {
    return this.page.getByRole('grid').or(this.page.getByRole('table')).first();
  }

  get rows(): Locator {
    return this.grid.getByRole('row').filter({ has: this.page.getByRole('cell') });
  }

  get eventCombo(): Locator {
    return this.page.getByRole('combobox').first();
  }

  get sessionCombo(): Locator {
    return this.page.getByRole('combobox').nth(1);
  }

  get openScannerButton(): Locator {
    return this.page.getByRole('button', { name: /open scanner/i });
  }

  get refreshButton(): Locator {
    return this.page.getByRole('button', { name: /refresh/i });
  }

  async selectEvent(name: string): Promise<void> {
    await this.eventCombo.click();
    await this.page.getByRole('option', { name, exact: true }).click();
    await this.page.waitForLoadState('networkidle').catch(() => {});
    await this.page.waitForTimeout(800);
  }

  async selectSession(name: string): Promise<void> {
    await this.sessionCombo.click();
    await this.page.getByRole('option', { name, exact: true }).click();
    await this.page.waitForLoadState('networkidle').catch(() => {});
    await this.page.waitForTimeout(600);
  }

  async sessionOptions(): Promise<string[]> {
    await this.sessionCombo.click();
    const opts = await this.page.getByRole('option').allInnerTexts();
    await this.page.keyboard.press('Escape');
    return opts.map((s) => s.trim()).filter(Boolean);
  }

  /** Read a summary tile value by its label (Total, Registered, Checked In, …). */
  async tile(label: string): Promise<number> {
    const el = this.page.getByText(new RegExp(`^${label}$`, 'i')).first();
    const container = el.locator('xpath=ancestor::*[self::div][1]');
    return firstInt(await container.innerText());
  }

  async search(term: string): Promise<void> {
    await this.page.getByPlaceholder(/search participants/i).fill(term);
    await this.page.waitForTimeout(800);
  }

  // --- Row check in / out ---
  rowByText(text: string): Locator {
    return this.rows.filter({ hasText: text }).first();
  }

  checkInButton(row: Locator): Locator {
    return row.getByRole('button', { name: /check in/i });
  }

  checkOutButton(row: Locator): Locator {
    return row.getByRole('button', { name: /check out/i });
  }

  /** The participant status shown in a row. */
  async rowStatus(row: Locator): Promise<string> {
    const m = (await row.innerText()).match(/\b(REGISTERED|CHECKED_IN|CHECKED_OUT|CANCELLED)\b/);
    return m ? m[1] : '';
  }

  /** Scroll the grid's virtual scroller fully right so the CHECK IN / CHECK OUT
   *  columns (far right of a wide grid) are on-screen and clickable. */
  private async revealActions(): Promise<void> {
    const scroller = this.page.locator('.MuiDataGrid-virtualScroller').first();
    if (await scroller.count()) {
      await scroller.evaluate((el) => {
        el.scrollLeft = el.scrollWidth;
      });
      await this.page.waitForTimeout(300);
    }
  }

  /** Click Check In for a row and confirm any confirmation prompt. */
  async checkIn(row: Locator): Promise<void> {
    await this.revealActions();
    await this.checkInButton(row).click();
    await this.confirmIfPrompted();
    await this.page.waitForLoadState('networkidle').catch(() => {});
    await this.page.waitForTimeout(600);
  }

  async checkOut(row: Locator): Promise<void> {
    await this.revealActions();
    await this.checkOutButton(row).click();
    await this.confirmIfPrompted();
    await this.page.waitForLoadState('networkidle').catch(() => {});
    await this.page.waitForTimeout(600);
  }

  private async confirmIfPrompted(): Promise<void> {
    const confirm = this.page
      .locator('[role="dialog"]')
      .getByRole('button', { name: /confirm|yes|check in|check out|ok/i });
    if (await confirm.count()) await confirm.first().click().catch(() => {});
  }
}
