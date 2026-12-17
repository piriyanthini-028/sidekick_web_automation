import { test, expect } from '../../../fixtures/base';

/**
 * Events Management  —  ADM_029 (add), ADM_030 (view/edit), ADM_031 (filter by
 * status), ADM_032 (search). ADM_033 (sessions) and ADM_034 (email/WhatsApp
 * templates) are covered as documented fixmes below.
 *
 * Records accumulate on staging by design (no cleanup).
 */
test.describe('Events Management', () => {
  const stamp = () => Date.now();

  test('@smoke events list page loads', async ({ events }) => {
    await events.goto();
    await events.expectLoaded();
    for (const col of ['Title', 'Start', 'End', 'Organized By', 'Venue', 'Status']) {
      await expect(events.grid.getByRole('columnheader', { name: col, exact: true })).toBeVisible();
    }
  });

  test('ADM_029 add event with valid details appears in the list', async ({ events }) => {
    await events.goto();
    await events.expectLoaded();

    const before = await events.rowCount();
    const s = stamp();
    const title = `zz-event-${s}`;
    await events.addEvent({
      title,
      organizedBy: 'ZZ QA Org',
      venue: 'ZZ Venue',
      description: 'E2E automated event',
      start: '2027-03-20T09:00',
      end: '2027-03-20T17:00',
      status: 'DRAFT',
    });

    // The server total grows by one (the list's search box is non-functional — see
    // ADM_032 — so we confirm creation via the footer count, not by locating the row).
    await expect.poll(() => events.rowCount()).toBe(before + 1);
  });

  test('ADM_029 empty submit creates no event and keeps the form open', async ({ events }) => {
    await events.goto();
    await events.expectLoaded();
    const before = await events.rowCount();

    await events.openAdd();
    await events.createButton.click();
    await events.page.waitForTimeout(1000);
    expect(await events.isModalOpen()).toBe(true); // blocked, still open

    await events.page.getByRole('button', { name: /^cancel$/i }).first().click();
    await events.page.waitForTimeout(300);
    expect(await events.rowCount()).toBe(before);
  });

  test('ADM_030 clicking an event opens its detail with Info/Sessions/Email tabs', async ({
    events,
  }) => {
    await events.goto();
    await events.expectLoaded();
    await events.rows.first().click();
    await expect(events.page.getByRole('tab', { name: /info/i })).toBeVisible();
    await expect(events.page.getByRole('tab', { name: /sessions/i })).toBeVisible();
    await expect(events.page.getByRole('tab', { name: /email.*whatsapp/i })).toBeVisible();
    // Fields are read-only until Edit is clicked.
    await expect(events.page.getByRole('button', { name: /^edit$/i })).toBeVisible();
  });

  test('ADM_031 filter by status shows only that status', async ({ events }) => {
    await events.goto();
    await events.expectLoaded();
    await events.filterByStatus('ACTIVE');
    await expect
      .poll(async () => {
        const shown = await events.statuses();
        return shown.length > 0 && shown.every((s) => s === 'ACTIVE');
      })
      .toBe(true);
    await events.clearFilter();
  });

  // --- App bug: the Events search box does not filter the list. ---
  test('ADM_032 search by title', async () => {
    test.fixme(
      true,
      'Verified against staging: the "Search by title, organizer or venue" box does NOT filter ' +
        'the Events list — typing a non-matching term (e.g. zzzz9999) still shows every row, and ' +
        'typing a real title does not hide the others. Status filtering (ADM_031) works; only the ' +
        'text search is non-functional. App-side bug.',
    );
  });

  // --- Covered as documented fixmes ---
  test('ADM_033 add session to an event', async () => {
    test.fixme(
      true,
      'The manual scenario itself is incomplete ("Session details: to be updated after Sessions ' +
        'screen review"), so the exact fields are not yet defined. The Sessions tab is reachable ' +
        '(covered by ADM_030). Fill in once the Sessions form spec is finalised.',
    );
  });

  test('ADM_034 email & WhatsApp settings', async () => {
    test.fixme(
      true,
      'Involves rich-text template editors (bold/italic) and verifying templates persist on ' +
        'reopen. The Email & WhatsApp tab is reachable (covered by ADM_030). Needs a dedicated ' +
        'rich-text-editor interaction spec; deferred.',
    );
  });
});
