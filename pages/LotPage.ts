import { expect, Locator, Page } from '@playwright/test';

export interface LotDetails {
  title: string;
  favoritesCount: string;
  currentBid: string;
}

export class LotPage {
  readonly page: Page;
  readonly lotTitle: Locator;
  readonly favoritesButton: Locator;
  readonly favoritesCounter: Locator;
  readonly currentBid: Locator;

  constructor(page: Page) {
    this.page = page;
    this.lotTitle = page.locator('h1');
    this.favoritesButton = page.locator('button[title="favourite"]').first();
    this.favoritesCounter = this.favoritesButton.locator('span').last();
    this.currentBid = page.getByTestId('lot-bid-status-section').locator('[data-sentry-component="Amount"]');
  }

  async waitForPageLoad(): Promise<void> {
    await this.page.waitForLoadState('domcontentloaded');
    await expect(this.lotTitle).toBeVisible({ timeout: 20_000 });
  }

  async expectLotPage(): Promise<void> {
    await expect(this.page).toHaveURL(/\/l\//);
    await expect(this.lotTitle).toBeVisible();
    await expect(this.currentBid).toBeVisible();
  }

  async getLotDetails(): Promise<LotDetails> {
    await this.expectLotPage();

    const title = await this.getTitle();
    const favoritesCount = await this.getFavoritesCount();
    const currentBid = await this.getCurrentBid();

    return {
      title,
      favoritesCount,
      currentBid,
    };
  }

  async printLotDetails(): Promise<LotDetails> {
    const details = await this.getLotDetails();

    console.log(`Lot title: ${details.title}`);
    console.log(`Favorites: ${details.favoritesCount}`);
    console.log(`Current bid: ${details.currentBid}`);

    return details;
  }

  private async getTitle(): Promise<string> {
    const titleText = await this.lotTitle.textContent();
    return this.normalizeText(titleText ?? '');
  }

  private async getFavoritesCount(): Promise<string> {
    await expect(this.favoritesButton).toBeVisible();

    const favoritesText = await this.favoritesCounter.textContent();

    const countFromText = this.extractFirstNumber(favoritesText ?? '');

    if (countFromText !== null) {
      return countFromText;
    }

    const countAttribute = await this.favoritesButton.getAttribute('count');

    return this.extractFirstNumber(countAttribute ?? '') ?? '0';
  }

  private async getCurrentBid(): Promise<string> {
    const currentBidText = await this.currentBid.textContent();
    return this.normalizeText(currentBidText ?? '');
  }

  private normalizeText(value: string): string {
    return value.replace(/\s+/g, ' ').trim();
  }

  private extractFirstNumber(value: string): string | null {
    return value.match(/\d+/)?.[0] ?? null;
  }
}