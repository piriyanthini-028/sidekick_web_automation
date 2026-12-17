import { type Page, type Locator, expect } from '@playwright/test';

/**
 * Security Global Settings — nav "Security Management" -> /apps/security/settings/.
 * A single settings form: two numeric fields (Geo-fence Radius, Late Check-in Grace)
 * and three checkboxes, where "Require note + selfie" is only enabled while
 * "Allow out-of-perimeter scan submissions" is checked.
 */
export class SecuritySettingsPage {
  readonly page: Page;
  readonly path = '/apps/security/settings/';

  constructor(page: Page) {
    this.page = page;
  }

  async goto(): Promise<void> {
    await this.page.goto(this.path, { waitUntil: 'domcontentloaded' });
    await this.page.waitForLoadState('networkidle').catch(() => {});
    await expect(this.saveButton).toBeVisible();
  }

  get radiusInput(): Locator {
    return this.page.getByRole('spinbutton', { name: /Geo-fence Radius/i });
  }

  get graceInput(): Locator {
    return this.page.getByRole('spinbutton', { name: /Late Check-in Grace/i });
  }

  get requirePhoto(): Locator {
    return this.page.getByLabel(/Require photo evidence for reporting/i);
  }

  get allowOutOfPerimeter(): Locator {
    return this.page.getByLabel(/Allow out-of-perimeter scan submissions/i);
  }

  get requireNoteSelfie(): Locator {
    return this.page.getByLabel(/Require note \+ selfie for out-of-perimeter submissions/i);
  }

  get saveButton(): Locator {
    return this.page.getByRole('button', { name: /save settings/i });
  }

  async radius(): Promise<string> {
    return this.radiusInput.inputValue();
  }

  async grace(): Promise<string> {
    return this.graceInput.inputValue();
  }

  async setRadius(value: number | string): Promise<void> {
    await this.radiusInput.fill(String(value));
  }

  async setGrace(value: number | string): Promise<void> {
    await this.graceInput.fill(String(value));
  }

  async save(): Promise<void> {
    await this.saveButton.click();
    await this.page.waitForLoadState('networkidle').catch(() => {});
  }
}
