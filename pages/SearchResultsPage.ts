import { expect, Locator, Page } from '@playwright/test';

export class SearchResultsPage {
  readonly page: Page;
  readonly lotLinks: Locator;
  readonly noExactResultsMessage: Locator;
  readonly searchInput: Locator;

  constructor(page: Page) {
    this.page = page;
    this.lotLinks = page.locator('a[href*="/l/"]').filter({ has: page.locator('img') });
    this.noExactResultsMessage = page.getByText(/no exact results|check out these related objects/i)
    .first();
    this.searchInput = page.getByTestId('search-field').first();
  }

  async expectSearchResultsPage(query: string): Promise<void> {
    await expect(this.page).toHaveURL(new RegExp(`/en/.+${query}|[?&]q=${query}|search`, 'i'));
  }

  async waitForResults(): Promise<void> {
    await this.page.waitForLoadState('domcontentloaded');
    await expect(this.lotLinks.first()).toBeVisible({ timeout: 20_000 });
  }

  async waitForResultsOrEmptyState(): Promise<void> {
    await this.page.waitForLoadState('domcontentloaded');

    await expect
      .poll(async () => {
        const lotCount = await this.getLotCount();
        const noExactResultsVisible = await this.noExactResultsMessage
          .isVisible()
          .catch(() => false);

        return lotCount > 0 || noExactResultsVisible;
      }, { timeout: 20_000 })
      .toBeTruthy();
  }

  async getLotCount(): Promise<number> {
    return this.lotLinks.count();
  }

  async clickLotByIndex(index: number): Promise<void> {
    await expect(this.lotLinks.nth(index)).toBeVisible();
    await this.lotLinks.nth(index).click();
  }

  async getLotTitleByIndex(index: number): Promise<string> {
    const title = await this.lotLinks
      .nth(index)
      .locator('.c-lot-card__title, .c-extended-lot-card__title')
      .textContent();
    return title?.trim() ?? '';
  }
}
