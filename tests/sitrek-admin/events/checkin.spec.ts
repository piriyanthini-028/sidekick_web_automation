import { test, expect } from '../../../fixtures/base';

/**
 * Event Check-In Dashboard  —  ADM_041 (select event/session, counts, search),
 * ADM_042 (manual check in / check out), ADM_043 (QR scanner), ADM_044 (search).
 *
 * Uses the seeded event "The Security Event Asia 2026" (Day 01/02/03 sessions,
 * participants present). Records accumulate.
 */
const EVENT = 'The Security Event Asia 2026';
const SESSION = 'Day 01 - The Security Event Asia 2026';

test.describe('Event Check-In Dashboard', () => {
  const stamp = () => Date.now();

  test('@smoke check-in dashboard loads', async ({ checkIn }) => {
    await checkIn.goto();
    await expect(checkIn.openScannerButton).toBeVisible();
    await expect(checkIn.refreshButton).toBeVisible();
  });

  test('ADM_041 no data until an event is selected; counts load after', async ({ checkIn }) => {
    await checkIn.goto();
    // Before selecting an event the summary tiles are all zero.
    expect(await checkIn.tile('Total')).toBe(0);
    await expect(checkIn.page.getByText(/select an event/i).first()).toBeVisible();

    await checkIn.selectEvent(EVENT);
    // Counts load and the Total invariant holds: Total = Reg + In + Out + Cancelled.
    await expect
      .poll(async () => {
        const total = await checkIn.tile('Total');
        const reg = await checkIn.tile('Registered');
        const cin = await checkIn.tile('Checked In');
        const cout = await checkIn.tile('Checked Out');
        const canc = await checkIn.tile('Cancelled');
        return total > 0 && total === reg + cin + cout + canc;
      })
      .toBe(true);
  });

  test('ADM_041 session list depends on the selected event', async ({ checkIn }) => {
    await checkIn.goto();
    await checkIn.selectEvent(EVENT);
    const sessions = await checkIn.sessionOptions();
    // Every option belongs to the chosen event (plus an "All Sessions" entry).
    expect(sessions.some((s) => /day 0\d/i.test(s))).toBe(true);
    expect(sessions.every((s) => /all sessions/i.test(s) || /2026/.test(s))).toBe(true);
  });

  test('ADM_044 search filters the participants table', async ({ checkIn }) => {
    await checkIn.goto();
    await checkIn.selectEvent(EVENT);
    await expect.poll(() => checkIn.rows.count()).toBeGreaterThan(0);

    await checkIn.search('zzzz9999');
    await expect.poll(() => checkIn.rows.count()).toBe(0);
    await checkIn.search('');
  });

  test('ADM_042 manual check in then check out updates status', async ({ participants, checkIn }) => {
    // Seed a fresh REGISTERED participant so there is always one to check in.
    const s = stamp();
    const name = `zz-ci-${s}`;
    await participants.goto();
    await participants.expectLoaded();
    await participants.selectEvent(EVENT);
    await participants.addParticipant({
      name,
      designation: 'Officer',
      company: 'ZZ',
      address: 'Jaffna',
      phone: '0771234567',
      email: `zz-ci-${s}@example.com`,
      session: SESSION,
    });

    await checkIn.goto();
    await checkIn.selectEvent(EVENT);
    await checkIn.selectSession(SESSION); // Check In is enabled only for a specific session
    await checkIn.search(name);
    const row = checkIn.rowByText(name);
    await expect(row).toBeVisible();
    expect(await checkIn.rowStatus(row)).toBe('REGISTERED');

    // Check in → CHECKED_IN.
    await checkIn.checkIn(row);
    await expect
      .poll(async () => checkIn.rowStatus(checkIn.rowByText(name)))
      .toBe('CHECKED_IN');

    // Check out → CHECKED_OUT.
    await checkIn.checkOut(checkIn.rowByText(name));
    await expect
      .poll(async () => checkIn.rowStatus(checkIn.rowByText(name)))
      .toBe('CHECKED_OUT');
  });

  test('ADM_043 Open Scanner shows the scanner', async ({ checkIn }) => {
    await checkIn.goto();
    await checkIn.selectEvent(EVENT);
    await checkIn.openScannerButton.click();
    // The scanner opens (camera view / a scanner dialog). We assert the UI appears;
    // a live QR scan needs a real camera and is covered as a fixme below.
    await expect(
      checkIn.page.getByText(/scan|camera|qr/i).first().or(checkIn.page.locator('video').first()),
    ).toBeVisible();
  });

  // --- Needs a real camera; to be run by the tester. ---
  test('ADM_043 check in / out by scanning a QR code', async () => {
    test.fixme(
      true,
      'Scanning a participant QR with the device camera cannot run headless (no camera feed). ' +
        'The scanner UI opening is covered above; the live-scan check-in/out and invalid-QR ' +
        'rejection must be run on a device with a camera — to be run by the tester.',
    );
  });
});
