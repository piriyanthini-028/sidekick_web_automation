import { type Page, type Locator } from '@playwright/test';
import { BaListPage } from './BaListPage';
import { BA_PATHS } from './paths';

/**
 * Customer Sites — "Branch Security Operations > Customer Sites" (SITE-01/02).
 * Table columns: LOCATION, CODE, ADDRESS, CLIENT, ASSIGNED CSM, STATUS, QR STATUS.
 * Add Location picks a Client and an Assigned CSM; name/address/coordinates are
 * taken from the client and a QR is generated (Active).
 */
export class CustomerSitesPage extends BaListPage {
  constructor(page: Page) {
    super(page, {
      path: BA_PATHS.sites,
      title: /Customer Sites|Branch Locations|Locations/i,
      primaryAction: /add location/i,
    });
  }

  private get dialog(): Locator {
    return this.page
      .locator('.MuiModal-root, .MuiDialog-root, [role="dialog"]')
      .filter({ has: this.page.getByRole('button', { name: /create location|save|create/i }) })
      .last();
  }

  get createButton(): Locator {
    return this.dialog.getByRole('button', { name: /create location|^create$|^save$/i }).first();
  }

  async openAddForm(): Promise<void> {
    await this.primaryAction.click();
    await this.createButton.waitFor({ state: 'visible' });
  }

  async isModalOpen(): Promise<boolean> {
    return (await this.page.getByRole('button', { name: /create location|^create$|^save$/i }).count()) > 0;
  }

  async cancelModal(): Promise<void> {
    await this.page.getByRole('button', { name: /^cancel$/i }).first().click().catch(() => {});
    await this.page.keyboard.press('Escape').catch(() => {});
    await this.page.waitForTimeout(300);
  }

  /** Pick the first real EXISTING option in the Nth combobox of the Add Location dialog.
   *  Skips placeholders and the Client dropdown's "+ Add new customer (patrolling only)"
   *  entry, which would open an 8-field new-customer sub-form instead of reusing a client. */
  private async selectFirstOption(index: number): Promise<string> {
    const combo = this.dialog.getByRole('combobox').nth(index);
    await combo.click();
    await this.page.waitForTimeout(500);
    const opts = this.page.getByRole('option');
    const n = await opts.count();
    for (let i = 0; i < n; i++) {
      const label = (await opts.nth(i).innerText()).trim();
      if (label && !/^(none|select|choose)/i.test(label) && !/add new/i.test(label)) {
        await opts.nth(i).click();
        await this.page.waitForTimeout(400);
        return label;
      }
    }
    await this.page.keyboard.press('Escape');
    return '';
  }

  async selectClient(): Promise<string> {
    return this.selectFirstOption(0);
  }

  async selectAssignedCsm(): Promise<string> {
    // The Assigned CSM combobox is the last one (after any new-customer fields render).
    // CSM options are people's names, so require an alphabetic label (skip numeric ones).
    const combos = this.dialog.getByRole('combobox');
    return this.pickRealOption(combos.nth((await combos.count()) - 1), /[a-z]/i);
  }

  /** Pick the first real option of a combobox (skips placeholders and "add new").
   *  If `must` is given, the option label must also match it (e.g. alphabetic names). */
  private async pickRealOption(combo: Locator, must?: RegExp): Promise<string> {
    await combo.click();
    await this.page.waitForTimeout(500);
    const opts = this.page.getByRole('option');
    const n = await opts.count();
    for (let i = 0; i < n; i++) {
      const label = (await opts.nth(i).innerText()).trim();
      if (!label || /^(none|select|choose)/i.test(label) || /add new/i.test(label)) continue;
      if (must && !must.test(label)) continue;
      await opts.nth(i).click();
      await this.page.waitForTimeout(300);
      return label;
    }
    await this.page.keyboard.press('Escape');
    return '';
  }

  /** Choose the "+ Add new customer (patrolling only)" entry in the Client dropdown,
   *  which reveals the full new-customer + location sub-form. */
  private async chooseAddNewCustomer(): Promise<void> {
    await this.dialog.getByRole('combobox').nth(0).click();
    await this.page.waitForTimeout(400);
    await this.page.getByRole('option', { name: /add new customer/i }).first().click();
    await this.page.waitForTimeout(500);
  }

  /** Fill a sub-form text field by its label (no-op if absent). */
  private async fillByLabel(label: RegExp, value: string): Promise<void> {
    await this.dialog.getByLabel(label).first().fill(value).catch(() => {});
  }

  /** Create a location end-to-end by adding a brand-new customer (guaranteed new row):
   *  pick "+ Add new customer", fill the org/location/coords/contact fields, pick a CSM,
   *  and submit. Returns the names used and whether the modal closed. */
  async createLocation(): Promise<{ client: string; csm: string; closed: boolean }> {
    await this.openAddForm();
    await this.chooseAddNewCustomer();

    const stamp = Date.now();
    const org = `zz-ba-site-${stamp}`;
    await this.fillByLabel(/organisation name|organization name/i, org);
    await this.fillByLabel(/^address/i, 'No. 1, E2E Street, Colombo');
    await this.fillByLabel(/location name/i, `E2E Location ${stamp}`);
    await this.fillByLabel(/contact name/i, 'E2E Contact');
    await this.fillByLabel(/contact phone|phone/i, `07${String(stamp).slice(-8)}`);
    await this.fillByLabel(/email/i, `${org}@example.com`);
    // Latitude/Longitude are number inputs (role=spinbutton), not textboxes.
    const nums = this.dialog.getByRole('spinbutton');
    await nums.nth(0).fill('6.9271').catch(() => {});
    await nums.nth(1).fill('79.8612').catch(() => {});

    const csm = await this.selectAssignedCsm();
    await this.createButton.click();
    await this.page.waitForLoadState('networkidle').catch(() => {});
    await this.page.waitForTimeout(1_500);
    const closed = !(await this.isModalOpen());
    return { client: org, csm, closed };
  }
}
