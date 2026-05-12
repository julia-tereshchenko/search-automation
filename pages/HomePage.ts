import { expect, Locator, Page } from '@playwright/test';

export class HomePage {
  readonly page: Page;
  readonly searchInput: Locator;
  readonly searchButton: Locator;

  constructor(page: Page) {
    this.page = page;

    this.searchInput = page.getByTestId('search-field').first();
    this.searchButton = page.getByTestId('text-field-prefix').getByRole('button').first();
  }

  async goto(): Promise<void> {
    await this.page.goto('/en/');
    await this.acceptCookiesIfVisible();
  }

  async acceptCookiesIfVisible(): Promise<void> {
    await this.page.waitForLoadState('domcontentloaded');
    await this.page.waitForTimeout(1500);

    const accepted = await this.page.evaluate(() => {
      const host = document.querySelector('#usercentrics-cmp-ui');
      if (!host?.shadowRoot) return false;

      const selectors = [
        'button[data-action-type="accept"]',
        'button[data-testid="uc-accept-all-button"]',
      ];

      for (const sel of selectors) {
        const button = host.shadowRoot.querySelector<HTMLButtonElement>(sel);
        if (button) {
          button.click();
          return true;
        }
      }

      return false;
    });

    if (accepted) {
      await this.page.waitForFunction(
        () => {
          const host = document.querySelector('#usercentrics-cmp-ui');
          return !host?.shadowRoot?.querySelector('#uc-main-dialog');
        },
        { timeout: 5000 }
      );
    }
  }

  async searchByClick(query: string): Promise<void> {
    await expect(this.searchInput).toBeVisible();
    await this.searchInput.fill(query);
    await this.searchButton.click();
  }

  async searchByEnter(query: string): Promise<void> {
    await expect(this.searchInput).toBeVisible();
    await this.searchInput.fill(query);
    await this.searchInput.press('Enter');
  }
}