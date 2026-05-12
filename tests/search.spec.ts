import { expect, test } from '@playwright/test';
import { HomePage } from '../pages/HomePage';
import { LotPage } from '../pages/LotPage';
import { SearchResultsPage } from '../pages/SearchResultsPage';

const SEARCH_QUERY = 'train';
const SECOND_LOT_INDEX = 1;

test.describe('Catawiki Search — Home Assignment Flow', () => {
  test('searches for train, opens the second lot and prints lot details', async ({ page }) => {
    const homePage = new HomePage(page);
    const resultsPage = new SearchResultsPage(page);
    const lotPage = new LotPage(page);

    await test.step('Open Catawiki home page and search for train', async () => {
      await homePage.goto();
      await homePage.searchByClick(SEARCH_QUERY);

      await resultsPage.expectSearchResultsPage(SEARCH_QUERY);
      await resultsPage.waitForResults();
      await expect.poll(() => resultsPage.getLotCount()).toBeGreaterThanOrEqual(2);
    });

    await test.step('Open the second lot from search results', async () => {
      await resultsPage.clickLotByIndex(SECOND_LOT_INDEX);
      await lotPage.waitForPageLoad();
      await lotPage.expectLotPage();
    });

    await test.step('Verify and print required lot details', async () => {
      const details = await lotPage.printLotDetails();

      expect(details.title, 'Lot title should be visible').not.toHaveLength(0);
      expect(details.favoritesCount, 'Favorites counter should be numeric').toMatch(/^\d+$/);
      expect(details.currentBid, 'Current bid should contain a visible bid value').not.toHaveLength(0);

      await test.info().attach('lot-details', {
        body: JSON.stringify(details, null, 2),
        contentType: 'application/json',
      });
    });
  });
});
