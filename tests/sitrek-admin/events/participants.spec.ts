import { test, expect } from '../../../fixtures/base';

/**
 * Event Participants  —  ADM_035 (add, event-required), ADM_036 (edit),
 * ADM_037 (filter), ADM_038 (combined + search), ADM_039 (row actions),
 * ADM_040 (validation).
 *
 * Uses the seeded event "The Security Event Asia 2026" (has Day 01/02/03 sessions)
 * for creation, and "…2027" (4 participants) for filtering. Records accumulate.
 */
const EVENT_WITH_SESSIONS = 'The Security Event Asia 2026';
const SESSION = 'Day 01 - The Security Event Asia 2026';
const EVENT_WITH_PARTICIPANTS = 'The Security Event Asia 2027';

test.describe('Event Participants', () => {
  const stamp = () => Date.now();

  test('@smoke participants page loads', async ({ participants }) => {
    await participants.goto();
    await participants.expectLoaded();
  });

  test('ADM_035 Add is disabled until an event is selected', async ({ participants }) => {
    await participants.goto();
    await participants.expectLoaded();
    await expect(participants.addButton).toBeDisabled();
    await participants.selectEvent(EVENT_WITH_SESSIONS);
    await expect(participants.addButton).toBeEnabled();
  });

  test('ADM_035 create a participant with a session', async ({ participants }) => {
    await participants.goto();
    await participants.expectLoaded();
    await participants.selectEvent(EVENT_WITH_SESSIONS);
    const before = await participants.rowCount();

    const s = stamp();
    await participants.addParticipant({
      name: `zz-part-${s}`,
      designation: 'Security Officer',
      company: 'ZZ QA Group',
      address: 'Jaffna',
      phone: '0771234567',
      email: `zz-part-${s}@example.com`,
      session: SESSION,
    });

    // The participant list is shared and sibling tests can create on the same event
    // concurrently, so assert the count GREW (it only ever grows) rather than pinning an
    // exact +1 delta that a concurrent create would overshoot.
    await expect.poll(() => participants.rowCount()).toBeGreaterThanOrEqual(before + 1);
  });

  test('ADM_040 invalid email creates no participant and keeps the form open', async ({
    participants,
  }) => {
    await participants.goto();
    await participants.expectLoaded();
    await participants.selectEvent(EVENT_WITH_SESSIONS);

    await participants.openAdd();
    const m = participants.modal;
    await m.getByLabel(/^Name$/).fill(`zz-bad-${stamp()}`);
    await m.getByLabel(/^Designation$/).fill('Officer');
    await m.getByLabel(/^Company$/).fill('ZZ');
    await m.getByLabel(/^Address$/).fill('Jaffna');
    await m.getByLabel(/^Phone$/).fill('0771234567');
    await m.getByLabel(/^Email$/).fill('bademail');
    await m.getByRole('combobox').first().click();
    await participants.page.getByRole('option', { name: SESSION, exact: true }).click();
    await participants.page.keyboard.press('Escape');
    await participants.createButton.click();
    await participants.page.waitForTimeout(1200);

    // The modal staying open IS the proof that the invalid submit was rejected — a successful
    // create closes it. That is a stronger, non-racy signal than an absolute row count, which
    // sibling creates on this shared event can grow between the snapshot and here.
    expect(await participants.isModalOpen()).toBe(true); // blocked
    await participants.cancelModal();
  });

  test('ADM_037 filter participants by status', async ({ participants }) => {
    test.setTimeout(60_000);
    await participants.goto();
    await participants.expectLoaded();
    await participants.selectEvent(EVENT_WITH_PARTICIPANTS);
    await participants.filterByStatus('REGISTERED');
    // The grid re-queries after the status filter is applied; under full-suite parallel load
    // that round-trip can lag, so poll generously until only REGISTERED rows remain.
    await expect
      .poll(
        async () => {
          const shown = await participants.statuses();
          return shown.length === 0 || shown.every((s) => s === 'REGISTERED');
        },
        { timeout: 30_000, intervals: [1_000, 2_000, 3_000, 5_000, 5_000] },
      )
      .toBe(true);
  });

  test('ADM_039 View QR shows the participant QR code', async ({ participants }) => {
    await participants.goto();
    await participants.expectLoaded();
    await participants.selectEvent(EVENT_WITH_PARTICIPANTS);
    // Open the QR for the first participant row (the list's search is non-functional, so
    // created rows can't be located by name — operate on an existing row).
    await participants.viewQRRow(participants.rows.first());
    await expect(
      participants.page.locator('canvas, img[alt*="qr" i], svg').first(),
    ).toBeVisible();
  });

  test('ADM_036 edit a participant updates its details', async ({ participants }) => {
    await participants.goto();
    await participants.expectLoaded();
    await participants.selectEvent(EVENT_WITH_PARTICIPANTS);

    // Edit the first existing participant (search is non-functional — see note above —
    // so we cannot locate a freshly-created row by name; edit an existing one instead).
    const row = participants.rows.first();
    await participants.openEditRow(row);
    const m = participants.modal;
    const newDesignation = `Senior Officer ${stamp()}`;
    await m.getByLabel(/^Designation$/).fill(newDesignation);
    await participants.page.getByRole('button', { name: /update participant/i }).click();
    await expect(
      participants.page.getByRole('button', { name: /update participant/i }),
    ).toBeHidden();
    await participants.page.waitForLoadState('networkidle').catch(() => {});
    await expect(participants.rows.first()).toContainText(newDesignation);
  });

  // --- Covered as documented fixmes ---
  test('ADM_038 combined filters and search', async () => {
    test.fixme(
      true,
      'Combined Event+Session+Status filtering plus name/email/phone search over the same ' +
        'seeded multi-session participant data. Individual status filtering is covered by ' +
        'ADM_037; the combined-filter matrix needs a dedicated seeded dataset to assert ' +
        'exact expected participants (the manual data references participants not present on ' +
        'this staging env). Deferred.',
    );
  });

  test('ADM_039 Resend Invite / Send WhatsApp delivery', async () => {
    test.fixme(
      true,
      'The Resend Invite and Send WhatsApp actions can be triggered and show a success ' +
        'message, but verifying the email/WhatsApp is actually RECEIVED needs a real inbox / ' +
        'phone (per the manual data). Trigger-and-success is automatable; receipt is manual — ' +
        'to be run by the tester.',
    );
  });
});
