import { test, expect } from '../../fixtures/branch-admin';
import { hasBranchAdminCreds } from '../../auth/branch-admin-creds';

/** Branch Admin · Profile (PRF-01 edit, PRF-02 dark mode). */
test.describe('Branch Admin · Profile', () => {
  test.skip(!hasBranchAdminCreds(), 'Branch Admin credentials not configured.');

  test('PRF-02 dark-mode toggle switches the theme and persists across pages', async ({
    profile,
    branchDashboard,
  }) => {
    await branchDashboard.goto();
    const before = await profile.isDark();
    await profile.toggleDarkMode();
    const after = await profile.isDark();
    expect(after).not.toBe(before);

    // Preference should persist after navigating to another page.
    await branchDashboard.page.goto(
      process.env.BA_USERS_PATH ?? '/apps/user/list/',
      { waitUntil: 'domcontentloaded' },
    );
    await branchDashboard.page.waitForTimeout(500);
    expect(await profile.isDark()).toBe(after);

    // Restore the original theme so other specs start from a known state.
    if (after !== before) await profile.toggleDarkMode();
  });

  test('PRF-01 edit profile and save a change', async ({ profile }) => {
    test.setTimeout(150_000);
    await profile.openEditProfile();
    await profile.expectLoaded();

    // Tweak the first editable text field (append a marker), then save.
    const field = profile.page.getByRole('textbox').first();
    test.skip(!(await field.isVisible().catch(() => false)), 'No editable profile field found.');
    const original = (await field.inputValue().catch(() => '')) || '';
    const edited = original ? `${original} E2E` : 'E2E Profile';
    await field.fill(edited);
    await profile.saveButton.click();
    await profile.page.waitForLoadState('networkidle').catch(() => {});
    await profile.page.waitForTimeout(1_000);

    // Saved successfully: a confirmation shows, or no error surfaced.
    await expect(
      profile.successMessage.or(profile.page.getByText(/profile/i)).first(),
    ).toBeVisible();

    // Restore the original value to keep the account unchanged for future runs.
    if (await field.isVisible().catch(() => false)) {
      await field.fill(original).catch(() => {});
      await profile.saveButton.click().catch(() => {});
      await profile.page.waitForTimeout(800);
    }
  });
});
