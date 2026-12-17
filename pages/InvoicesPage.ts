import { type Locator } from '@playwright/test';
import { ListPage } from './ListPage';

export type InvoiceInput = {
  business: string;
  itemName: string;
  description: string;
  price: string;
};

/** Invoices list — nav "Payments" (under Payment & Invoices) -> /apps/invoice/list/. */
export class InvoicesPage extends ListPage {
  readonly path = '/apps/invoice/list/';
  readonly title = /Invoice List/i;
  readonly createPath = '/apps/invoice/create/';

  /** Click a day number (role=option) in an open calendar; match by visible text. */
  private async clickDay(day: number): Promise<void> {
    await this.page
      .locator('[role="option"]')
      .filter({ hasText: new RegExp(`^${day}$`) })
      .first()
      .click();
  }

  /** Pick a single day in the calendar that a date field opens. */
  private async pickDay(label: string, day: number): Promise<void> {
    await this.page.getByLabel(label).click();
    await this.clickDay(day);
  }

  /** Billing Period is a date-range picker: pick a start day then an end day. */
  private async pickRange(label: string, startDay: number, endDay: number): Promise<void> {
    await this.page.getByLabel(label).click();
    await this.clickDay(startDay);
    await this.clickDay(endDay);
  }

  /**
   * Create an invoice via the Create Invoice page. Invoice Date defaults to today;
   * Billing Period and Due Date are calendar pickers. The single item row's inputs
   * (Item Name / Description / Price) are the text inputs that follow the three date
   * fields on the form.
   */
  async createInvoice({ business, itemName, description, price }: InvoiceInput): Promise<void> {
    await this.page.goto(this.createPath, { waitUntil: 'domcontentloaded' });
    await this.page.waitForLoadState('networkidle').catch(() => {});

    await this.page.getByRole('combobox').first().click();
    await this.page.getByRole('option', { name: business, exact: true }).click();

    // Item row (Item Name, Description, Price) — the text inputs after the date fields.
    const texts = this.page.locator('input[type="text"]');
    await texts.nth(3).fill(itemName);
    await texts.nth(4).fill(description);
    await texts.nth(5).fill(price);

    await this.pickRange('Billing Period', 1, 28);
    await this.pickDay('Due Date', 28);

    await this.page.getByRole('button', { name: /create and send invoice/i }).click();
    await this.page.waitForLoadState('networkidle').catch(() => {});
  }

  // ---------------------------------------------------------------------------
  // Create-page item editing (ADM_023 / ADM_024)
  // ---------------------------------------------------------------------------

  async gotoCreate(): Promise<void> {
    await this.page.goto(this.createPath, { waitUntil: 'domcontentloaded' });
    await this.page.waitForLoadState('networkidle').catch(() => {});
  }

  get createButton(): Locator {
    return this.page.getByRole('button', { name: /create and send invoice/i });
  }

  get addItemButton(): Locator {
    return this.page.getByRole('button', { name: /add item/i });
  }

  /** The grand-total line on the create page, e.g. "Total: LKR 1500.00". */
  get totalLabel(): Locator {
    return this.page.locator('text=/Total: LKR/i').first();
  }

  /** The three text inputs for item `index0` (0-based): 0=name, 1=description, 2=price.
   *  Item inputs follow the three date fields, three inputs per item row. */
  private itemInput(index0: number, field: 0 | 1 | 2): Locator {
    return this.page.locator('input[type="text"]').nth(3 + index0 * 3 + field);
  }

  async setItem(index0: number, name: string, price: string): Promise<void> {
    await this.itemInput(index0, 0).fill(name);
    await this.itemInput(index0, 2).fill(price);
  }

  async setItemPrice(index0: number, price: string): Promise<void> {
    await this.itemInput(index0, 2).fill(price);
  }

  async addItem(): Promise<void> {
    await this.addItemButton.click();
    await this.page.waitForTimeout(300);
  }

  /** Remove the last item row (red delete icon button). */
  async removeLastItem(): Promise<void> {
    await this.page.locator('button.MuiButton-containedError').last().click();
    await this.page.waitForTimeout(400);
  }

  /** Number of item rows currently on the create form (one delete button per row). */
  async itemRowCount(): Promise<number> {
    return this.page.locator('button.MuiButton-containedError').count();
  }

  /** The numeric grand total parsed from the "Total: LKR x" line. */
  async totalAmount(): Promise<number> {
    const t = (await this.totalLabel.innerText()).replace(/[^0-9.]/g, '');
    return parseFloat(t || '0');
  }

  /** Field-level validation messages shown on the create form. */
  get validationErrors(): Locator {
    return this.page.getByText(/required|select business/i);
  }

  async submitCreate(): Promise<void> {
    await this.createButton.click();
    await this.page.waitForTimeout(1_500);
  }

  // ---------------------------------------------------------------------------
  // List filters (ADM_027 / ADM_028)
  // ---------------------------------------------------------------------------

  /** Open the Filter panel if it is not already open (idempotent). */
  async openFilter(): Promise<void> {
    if ((await this.page.getByText('Filter by Status').count()) === 0) {
      await this.page.getByRole('button', { name: /filter/i }).first().click();
      await this.page.waitForTimeout(500);
    }
  }

  private async selectFilter(label: string, option: string): Promise<void> {
    await this.openFilter();
    const control = this.page.locator('.MuiFormControl-root').filter({ hasText: label }).first();
    await control.getByRole('combobox').click();
    await this.page.getByRole('option', { name: option, exact: true }).click();
    await this.page.waitForLoadState('networkidle').catch(() => {});
    await this.page.waitForTimeout(800);
  }

  async filterByStatus(status: string): Promise<void> {
    await this.selectFilter('Filter by Status', status);
  }

  async filterByClient(client: string): Promise<void> {
    await this.selectFilter('Filter by Client', client);
  }

  /** The status badge text of every currently-visible data row (upper-cased). */
  async visibleStatuses(): Promise<string[]> {
    await this.page.waitForLoadState('networkidle').catch(() => {});
    const cells = this.rows.getByText(/^(PENDING|PAID|CANCELLED|OVERDUE)$/i);
    return (await cells.allInnerTexts()).map((s) => s.trim().toUpperCase());
  }

  /** Cancel the first PENDING invoice via its row ⋮ → Cancel → Confirm Cancel.
   *  Returns the invoice number of the row it cancelled, bound atomically so the caller
   *  verifies the exact invoice that was acted on. */
  async cancelFirstPending(): Promise<string> {
    const first = this.rows.filter({ hasText: 'PENDING' }).first();
    const no = (await first.getByRole('cell').first().innerText()).trim();
    // Re-locate by the captured number so the menu action targets that exact row.
    const row = this.rows.filter({ hasText: no }).first();
    await row.getByRole('button').last().click();
    await this.page.getByRole('menuitem', { name: /^cancel/i }).click();
    await this.page.getByRole('button', { name: /confirm cancel/i }).click();
    await this.page.waitForLoadState('networkidle').catch(() => {});
    return no;
  }

  /** The invoice number (first cell) of the first PENDING invoice row. */
  async firstPendingNumber(): Promise<string> {
    const row = this.rows.filter({ hasText: 'PENDING' }).first();
    return (await row.getByRole('cell').first().innerText()).trim();
  }

  /** The status shown for the invoice whose row contains `invoiceNo`. */
  async statusOf(invoiceNo: string): Promise<string> {
    const cell = this.rows
      .filter({ hasText: invoiceNo })
      .first()
      .getByText(/^(PENDING|PAID|CANCELLED|OVERDUE)$/i)
      .first();
    return (await cell.innerText()).trim().toUpperCase();
  }

  /** Mark the first PENDING invoice paid via its row ⋮ → Pay → Save changes. */
  async payFirstPending(): Promise<void> {
    const row = this.rows.filter({ hasText: 'PENDING' }).first();
    await row.getByRole('button').last().click();
    await this.page.getByRole('menuitem', { name: /^pay$/i }).click();
    // "Pay Invoice" dialog: Remarks is optional.
    await this.page
      .getByRole('textbox', { name: /remarks/i })
      .fill('E2E automated payment')
      .catch(() => {});
    await this.page.getByRole('button', { name: /save changes/i }).click();
    await this.page.waitForLoadState('networkidle').catch(() => {});
  }
}
