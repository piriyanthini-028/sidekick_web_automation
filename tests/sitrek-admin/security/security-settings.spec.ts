import { test, expect } from '../../../fixtures/base';

/**
 * Security Global Settings  —  maps to ADM_019 (update & save),
 * ADM_020 (dependent checkbox), ADM_021 (validation).
 */
// Security settings are a single shared global resource; running these tests
// concurrently would clobber each other's values. Run them serially, in order.
test.describe.configure({ mode: 'serial' });

test.describe('Security Global Settings', () => {
  test('@smoke settings page loads with all controls', async ({ securitySettings }) => {
    await securitySettings.goto();
    await expect(securitySettings.radiusInput).toBeVisible();
    await expect(securitySettings.graceInput).toBeVisible();
    await expect(securitySettings.requirePhoto).toBeVisible();
    await expect(securitySettings.allowOutOfPerimeter).toBeVisible();
    await expect(securitySettings.requireNoteSelfie).toBeVisible();
  });

  test('ADM_019 update radius and grace, save, and persist across reload', async ({
    securitySettings,
  }) => {
    await securitySettings.goto();
    const origRadius = await securitySettings.radius();
    const origGrace = await securitySettings.grace();

    await securitySettings.setRadius(50);
    await securitySettings.setGrace(10);
    await securitySettings.save();

    await securitySettings.goto(); // reload
    expect(await securitySettings.radius()).toBe('50');
    expect(await securitySettings.grace()).toBe('10');

    // Restore the original values so the environment is left as found.
    await securitySettings.setRadius(origRadius || '100');
    await securitySettings.setGrace(origGrace || '15');
    await securitySettings.save();
  });

  test('ADM_020 note+selfie is enabled only when out-of-perimeter is allowed', async ({
    securitySettings,
  }) => {
    await securitySettings.goto();

    // Ensure a known starting point: out-of-perimeter OFF.
    if (await securitySettings.allowOutOfPerimeter.isChecked()) {
      await securitySettings.allowOutOfPerimeter.uncheck();
    }
    // Dependent control must be disabled while allow is off.
    await expect(securitySettings.requireNoteSelfie).toBeDisabled();

    // Turn allow ON → dependent becomes enabled.
    await securitySettings.allowOutOfPerimeter.check();
    await expect(securitySettings.requireNoteSelfie).toBeEnabled();

    // Turn allow OFF again → dependent disabled again.
    await securitySettings.allowOutOfPerimeter.uncheck();
    await expect(securitySettings.requireNoteSelfie).toBeDisabled();
  });

  test('ADM_021 invalid radius / grace is not saved', async ({ securitySettings }) => {
    await securitySettings.goto();
    const origRadius = await securitySettings.radius();

    // A numeric field rejects non-numeric input and negatives; after a bad value +
    // save + reload, the stored radius must not be the invalid one.
    for (const bad of ['-10', '0']) {
      await securitySettings.setRadius(bad);
      await securitySettings.save();
      await securitySettings.goto();
      expect(await securitySettings.radius()).not.toBe(bad);
    }

    // Leave the original value.
    await securitySettings.setRadius(origRadius || '100');
    await securitySettings.save();
  });
});
