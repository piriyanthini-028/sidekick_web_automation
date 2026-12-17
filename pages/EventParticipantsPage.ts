import { type Locator, expect } from '@playwright/test';
import { ListPage } from './ListPage';

export type ParticipantInput = {
  name: string;
  designation: string;
  company: string;
  address: string;
  phone: string;
  email: string;
  /** A session option label, e.g. "Day 01 - The Security Event Asia 2026". */
  session: string;
  status?: 'REGISTERED' | 'CHECKED_IN' | 'CHECKED_OUT' | 'CANCELLED';
};

/**
 * Event Participants — nav "Events" > Participants -> /apps/events/participants/.
 * The list is empty until an event is chosen in the Select-Event filter and applied;
 * Add is disabled until then. Row actions: Edit, View QR, Resend Invite, Send WhatsApp.
 */
export class EventParticipantsPage extends ListPage {
  readonly path = '/apps/events/participants/';
  readonly title = /Event Participants|Participants/i;

  async expectLoaded(): Promise<void> {
    await expect(this.notFound).toHaveCount(0);
    await expect(this.grid).toBeVisible();
    await expect(this.addButton).toBeVisible();
  }

  get addButton(): Locator {
    return this.page.getByRole('button', { name: /^add$/i });
  }

  get createButton(): Locator {
    return this.page.getByRole('button', { name: /create participant/i });
  }

  get modal(): Locator {
    return this.page
      .locator('.MuiModal-root, .MuiDialog-root, [role="dialog"]')
      .filter({ has: this.page.getByRole('button', { name: /create participant|update participant/i }) })
      .last();
  }

  /** Pick an event in the top filter and apply it (unlocks Add and loads the list). */
  async selectEvent(name: string): Promise<void> {
    await this.page.getByRole('combobox').first().click();
    await this.page.getByRole('option', { name, exact: true }).click();
    await this.page.getByRole('button', { name: /apply/i }).click();
    await this.page.waitForLoadState('networkidle').catch(() => {});
    await this.page.waitForTimeout(600);
  }

  rowByText(text: string): Locator {
    return this.rows.filter({ hasText: text }).first();
  }

  /** Create a participant (an event must already be selected). */
  async addParticipant(input: ParticipantInput): Promise<void> {
    await this.addButton.click();
    const m = this.modal;
    await m.getByLabel(/^Name$/).fill(input.name);
    await m.getByLabel(/^Designation$/).fill(input.designation);
    await m.getByLabel(/^Company$/).fill(input.company);
    await m.getByLabel(/^Address$/).fill(input.address);
    await m.getByLabel(/^Phone$/).fill(input.phone);
    await m.getByLabel(/^Email$/).fill(input.email);
    // Sessions multi-select (first combobox in the form).
    await m.getByRole('combobox').first().click();
    await this.page.getByRole('option', { name: input.session, exact: true }).click();
    await this.page.keyboard.press('Escape'); // close the multi-select popup
    if (input.status) {
      await m.getByRole('combobox').nth(1).click();
      await this.page.getByRole('option', { name: input.status, exact: true }).click();
    }
    await this.createButton.click();
    await this.page.waitForLoadState('networkidle').catch(() => {});
  }

  async openAdd(): Promise<void> {
    await this.addButton.click();
    await expect(this.modal).toBeVisible();
  }

  async isModalOpen(): Promise<boolean> {
    return (
      (await this.page.getByRole('button', { name: /create participant|update participant/i }).count()) >
      0
    );
  }

  async cancelModal(): Promise<void> {
    await this.page.getByRole('button', { name: /^cancel$/i }).first().click();
    await this.page.waitForTimeout(300);
  }

  // --- Row actions ---
  /** The ⋮ actions button of a row (far-right column of a wide grid). */
  private rowMenuButton(row: Locator): Locator {
    return row.getByRole('button').last();
  }

  private async openRowMenu(row: Locator): Promise<void> {
    // The ACTIONS column is the far-right column of a wide grid and is off-screen; scroll
    // the DataGrid's virtual scroller fully right so the ⋮ button becomes clickable.
    const scroller = this.page.locator('.MuiDataGrid-virtualScroller').first();
    if (await scroller.count()) {
      await scroller.evaluate((el) => {
        el.scrollLeft = el.scrollWidth;
      });
      await this.page.waitForTimeout(300);
    }
    const btn = this.rowMenuButton(row);
    await btn.click();
  }

  async openEditRow(row: Locator): Promise<void> {
    await this.openRowMenu(row);
    await this.page.getByRole('menuitem', { name: /edit/i }).click();
  }

  async viewQRRow(row: Locator): Promise<void> {
    await this.openRowMenu(row);
    await this.page.getByRole('menuitem', { name: /view qr/i }).click();
  }

  // --- Filter / search ---
  /** Filter by status via the always-visible Status combobox, then Apply.
   *  The top filter bar holds Select Event, Session and Status comboboxes. */
  async filterByStatus(status: string): Promise<void> {
    // Find the combobox whose options include participant statuses (the Status one).
    const combos = await this.page.getByRole('combobox').all();
    for (const c of combos) {
      await c.click();
      const opt = this.page.getByRole('option', { name: status, exact: true });
      if (await opt.count()) {
        await opt.click();
        break;
      }
      await this.page.keyboard.press('Escape').catch(() => {});
    }
    await this.page.getByRole('button', { name: /apply/i }).click();
    await this.page.waitForTimeout(800);
  }

  async statuses(): Promise<string[]> {
    const rows = await this.rows.all();
    const out: string[] = [];
    for (const r of rows) {
      const m = (await r.innerText()).match(/\b(REGISTERED|CHECKED_IN|CHECKED_OUT|CANCELLED)\b/);
      if (m) out.push(m[1]);
    }
    return out;
  }
}
