import { type Page, type Locator, expect } from '@playwright/test';
import { BA_PATHS } from './paths';

/**
 * Location Transfer (LTR-01/02): reassign sites from one CSM to another.
 * Flow: select a From CSM -> its assigned sites list; select a To CSM; tick one or
 * more sites; (optional) add a transfer note; click "Transfer Sites".
 */
export class LocationTransferPage {
  readonly page: Page;
  readonly path = BA_PATHS.locationTransfer;

  constructor(page: Page) {
    this.page = page;
  }

  async goto(): Promise<void> {
    await this.page.goto(this.path, { waitUntil: 'domcontentloaded' });
  }

  get notFound(): Locator {
    return this.page.getByText(/Page Not Found/i);
  }

  private combo(label: RegExp): Locator {
    return this.page
      .locator('.MuiFormControl-root')
      .filter({ hasText: label })
      .first()
      .getByRole('combobox');
  }

  get fromCsm(): Locator {
    return this.combo(/from (csm|manager)/i).or(this.page.getByRole('combobox').first()).first();
  }

  get toCsm(): Locator {
    return this.combo(/to (csm|manager)/i).or(this.page.getByRole('combobox').nth(1)).first();
  }

  get transferNote(): Locator {
    return this.page.getByRole('textbox', { name: /note|reason/i }).first();
  }

  get transferButton(): Locator {
    return this.page.getByRole('button', { name: /transfer sites?/i });
  }

  /** Checkboxes for the From-CSM's sites (first checkbox may be a "select all"). */
  get siteCheckboxes(): Locator {
    return this.page.getByRole('checkbox');
  }

  async expectLoaded(): Promise<void> {
    await expect(this.notFound).toHaveCount(0);
    await expect(this.transferButton.or(this.fromCsm).first()).toBeVisible();
  }

  /** Select the first real option in a combobox; returns the chosen label. */
  private async selectFirst(combo: Locator): Promise<string> {
    await combo.click();
    await this.page.waitForTimeout(300);
    const opts = this.page.getByRole('option');
    const n = await opts.count();
    for (let i = 0; i < n; i++) {
      const label = (await opts.nth(i).innerText()).trim();
      if (label && !/^(none|select)/i.test(label)) {
        await opts.nth(i).click();
        await this.page.waitForTimeout(400);
        return label;
      }
    }
    await this.page.keyboard.press('Escape');
    return '';
  }

  async selectFromCsm(): Promise<string> {
    return this.selectFirst(this.fromCsm);
  }

  /** All selectable option labels of a combobox (without choosing one). */
  private async optionLabels(combo: Locator): Promise<string[]> {
    await combo.click();
    await this.page.waitForTimeout(400);
    const opts = this.page.getByRole('option');
    const labels: string[] = [];
    for (let i = 0; i < (await opts.count()); i++) {
      const t = (await opts.nth(i).innerText()).trim();
      if (t && !/^(none|select|choose)/i.test(t)) labels.push(t);
    }
    await this.page.keyboard.press('Escape').catch(() => {});
    return labels;
  }

  /** Select a specific From CSM by its exact name. */
  async selectFromCsmByName(name: string): Promise<void> {
    await this.fromCsm.click();
    await this.page.waitForTimeout(300);
    await this.page.getByRole('option', { name, exact: true }).first().click();
    await this.page.waitForLoadState('networkidle').catch(() => {});
    await this.page.waitForTimeout(600);
  }

  /** Try each From CSM in turn and stop on the first one that actually has sites.
   *  Returns that CSM's name, or '' if no CSM has any transferable site. */
  async selectFromCsmWithSites(): Promise<string> {
    const names = await this.optionLabels(this.fromCsm);
    for (const name of names) {
      await this.selectFromCsmByName(name);
      if ((await this.siteCount()) > 0) return name;
    }
    return '';
  }

  async selectToCsm(): Promise<string> {
    return this.selectFirst(this.toCsm);
  }

  /** Select a To CSM whose name differs from `exclude` (can't transfer to the same CSM). */
  async selectToCsmExcluding(exclude: string): Promise<string> {
    await this.toCsm.click();
    await this.page.waitForTimeout(400);
    const opts = this.page.getByRole('option');
    for (let i = 0; i < (await opts.count()); i++) {
      const label = (await opts.nth(i).innerText()).trim();
      if (label && !/^(none|select|choose)/i.test(label) && label !== exclude) {
        await opts.nth(i).click();
        await this.page.waitForTimeout(300);
        return label;
      }
    }
    await this.page.keyboard.press('Escape').catch(() => {});
    return '';
  }

  /** Number of sites listed for the currently selected From CSM. */
  async siteCount(): Promise<number> {
    await this.page.waitForLoadState('networkidle').catch(() => {});
    return this.page.getByRole('row').filter({ has: this.page.getByRole('cell') }).count();
  }

  async selectFirstSite(): Promise<void> {
    const boxes = this.siteCheckboxes;
    const n = await boxes.count();
    // Skip a leading "select all" checkbox if there is more than one.
    await boxes.nth(n > 1 ? 1 : 0).check().catch(() => boxes.nth(n > 1 ? 1 : 0).click());
  }

  async transfer(note?: string): Promise<void> {
    if (note && (await this.transferNote.isVisible().catch(() => false))) {
      await this.transferNote.fill(note);
    }
    await this.transferButton.click();
    await this.page.waitForLoadState('networkidle').catch(() => {});
  }

  get successMessage(): Locator {
    return this.page
      .getByRole('alert')
      .or(this.page.getByText(/success|transferred|reassigned|updated|completed/i));
  }
}
