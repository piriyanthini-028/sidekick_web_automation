import { test, expect } from '../../../fixtures/base';

/** Invoices list (Sitrek Admin role). */
test.describe('Invoices', () => {
  // Several invoice tests mutate shared state by acting on "the first pending invoice"
  // (pay / cancel). No other spec file touches invoices, so running this file's tests
  // serially removes the same-file contention for pending rows without affecting the
  // rest of the (parallel) suite.
  test.describe.configure({ mode: 'serial' });

  test('@smoke invoices list page loads', async ({ invoices }) => {
    await invoices.goto();
    await invoices.expectLoaded();
    expect(await invoices.rowCount()).toBeGreaterThanOrEqual(0);
  });

  test('create invoice flow', async ({ invoices }) => {
    await invoices.createInvoice({
      business: 'ZZ QA Test Org',
      itemName: `E2E Item ${Date.now()}`,
      description: 'E2E automated test item',
      price: '1500',
    });
    await invoices.goto();
    await invoices.expectLoaded();
    expect(await invoices.rowCount()).toBeGreaterThan(0);
  });

  test('mark invoice as paid flow', async ({ invoices }) => {
    // Create a fresh invoice (so there is always a pending one to pay), then pay it.
    await invoices.createInvoice({
      business: 'ZZ QA Test Org',
      itemName: `E2E Item ${Date.now()}`,
      description: 'E2E automated test item',
      price: '2000',
    });
    await invoices.goto();
    await invoices.expectLoaded();
    const invoiceNo = await invoices.firstPendingNumber();
    await invoices.payFirstPending();
    await invoices.goto();
    await expect.poll(() => invoices.statusOf(invoiceNo)).toBe('PAID');
  });

  test('ADM_023 add and remove items updates the total', async ({ invoices }) => {
    await invoices.gotoCreate();

    // One item: total equals its price.
    await invoices.setItem(0, 'Item A', '1000');
    await expect.poll(() => invoices.totalAmount()).toBe(1000);

    // Add a second item: total is the sum.
    await invoices.addItem();
    await invoices.setItem(1, 'Item B', '500');
    expect(await invoices.itemRowCount()).toBe(2);
    await expect.poll(() => invoices.totalAmount()).toBe(1500);

    // Remove the second item: total drops back and the row is gone.
    await invoices.removeLastItem();
    expect(await invoices.itemRowCount()).toBe(1);
    await expect.poll(() => invoices.totalAmount()).toBe(1000);
  });

  test('ADM_024 create invoice validation blocks an incomplete form', async ({ invoices, page }) => {
    await invoices.gotoCreate();

    // Submit an empty form: it must be blocked (stays on the create page) and show
    // field-level validation messages — no invoice is created.
    await invoices.submitCreate();
    expect(page.url()).toContain('/apps/invoice/create');
    await expect(invoices.validationErrors.first()).toBeVisible();
  });

  test('ADM_026 cancel a pending invoice sets it to CANCELLED', async ({ invoices }) => {
    test.setTimeout(60_000);
    // Create a fresh pending invoice so there is always one to cancel.
    await invoices.createInvoice({
      business: 'ZZ QA Test Org',
      itemName: `E2E Cancel ${Date.now()}`,
      description: 'E2E automated test item',
      price: '900',
    });
    await invoices.goto();
    await invoices.expectLoaded();
    const invoiceNo = await invoices.cancelFirstPending();
    await invoices.goto();
    await expect.poll(() => invoices.statusOf(invoiceNo)).toBe('CANCELLED');
  });

  test('ADM_027 filter invoices by status and client', async ({ invoices }) => {
    test.setTimeout(60_000);
    await invoices.goto();
    await invoices.expectLoaded();

    // Status filter: every visible row shows the selected status.
    await invoices.filterByStatus('Paid');
    const paid = await invoices.visibleStatuses();
    expect(paid.length).toBeGreaterThan(0);
    expect(paid.every((s) => s === 'PAID')).toBe(true);

    await invoices.filterByStatus('Pending');
    const pending = await invoices.visibleStatuses();
    expect(pending.every((s) => s === 'PENDING')).toBe(true);

    // Client filter narrows the grid to that client's invoices.
    await invoices.filterByClient('ZZ QA Test Org');
    await expect(invoices.rows.first()).toContainText('ZZ QA Test Org');
  });

  test('ADM_028 combined filters reflect a status change', async ({ invoices }) => {
    test.setTimeout(90_000);
    // Ensure a pending ZZ QA invoice exists.
    await invoices.createInvoice({
      business: 'ZZ QA Test Org',
      itemName: `E2E Combined ${Date.now()}`,
      description: 'E2E automated test item',
      price: '1200',
    });
    await invoices.goto();
    await invoices.expectLoaded();

    // Combined filter: Client = ZZ QA Test Org AND Status = Pending.
    await invoices.filterByClient('ZZ QA Test Org');
    await invoices.filterByStatus('Pending');
    const statuses = await invoices.visibleStatuses();
    expect(statuses.length).toBeGreaterThan(0);
    expect(statuses.every((s) => s === 'PENDING')).toBe(true);
    await expect(invoices.rows.first()).toContainText('ZZ QA Test Org');

    // Status change: cancel the first pending one, then confirm it moves into the
    // Cancelled view for the same client (and leaves the Pending view).
    const invoiceNo = await invoices.cancelFirstPending();
    await invoices.goto();
    await invoices.filterByClient('ZZ QA Test Org');
    await invoices.filterByStatus('Cancelled');
    await expect.poll(() => invoices.statusOf(invoiceNo)).toBe('CANCELLED');
  });
});
