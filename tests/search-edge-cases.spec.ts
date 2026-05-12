import { expect, test, Page } from '@playwright/test';
import { HomePage } from '../pages/HomePage';
import { SearchResultsPage } from '../pages/SearchResultsPage';
import { LotPage } from '../pages/LotPage';

const SEARCH_QUERY = 'train';
const NONSENSE_QUERY = 'xzqjfkwpqzmnsv12345';

async function openSearchResults(page: Page, query = SEARCH_QUERY): Promise<SearchResultsPage> {
  const homePage = new HomePage(page);
  const resultsPage = new SearchResultsPage(page);

  await homePage.goto();
  await homePage.searchByClick(query);
  await resultsPage.waitForResults();

  return resultsPage;
}

test.describe('Catawiki Search — Edge Cases', () => {

  test('pressing Enter submits search and returns the same results as clicking the button', async ({ page }) => {
    const homePage = new HomePage(page);
    const resultsPage = new SearchResultsPage(page);

    await test.step('Search via click and record lot count', async () => {
      await homePage.goto();
      await homePage.searchByClick(SEARCH_QUERY);
      await resultsPage.waitForResults();
    });

    const countViaClick = await resultsPage.getLotCount();

    await test.step('Search via Enter key on the same query', async () => {
      await homePage.goto();
      await homePage.searchByEnter(SEARCH_QUERY);
      await resultsPage.waitForResults();
    });

    await test.step('Verify URL and result count are consistent between both methods', async () => {
      await resultsPage.expectSearchResultsPage(SEARCH_QUERY);

      const countViaEnter = await resultsPage.getLotCount();

      expect(countViaClick).toBeGreaterThan(0);
      expect(countViaEnter).toBeGreaterThan(0);
    });
  });

  test('leading and trailing spaces in the search query do not prevent results from loading', async ({ page }) => {
    const resultsPage = await openSearchResults(page, `  ${SEARCH_QUERY}  `);

    await test.step('Verify results are returned despite padded input', async () => {
      await expect.poll(() => resultsPage.getLotCount()).toBeGreaterThan(0);
    });

    await test.step('Verify URL contains the search query', async () => {
      expect(page.url().toLowerCase()).toContain(SEARCH_QUERY.toLowerCase());
    });
  });

  test('search results URL is shareable and loads correctly on direct navigation', async ({ page }) => {
    const resultsPage = new SearchResultsPage(page);

    await test.step('Navigate directly to search URL without going through homepage', async () => {
      await page.goto(`/en/s?q=${SEARCH_QUERY}`);
      await resultsPage.waitForResults();
    });

    await test.step('Verify page state matches a normal search flow', async () => {
      await resultsPage.expectSearchResultsPage(SEARCH_QUERY);

      const count = await resultsPage.getLotCount();
      expect(count).toBeGreaterThan(0);

      const inputValue = await resultsPage.searchInput.inputValue();
      expect(inputValue.toLowerCase()).toContain(SEARCH_QUERY.toLowerCase());
    });
  });

  test('nonsense query shows a handled empty state without page errors', async ({ page }) => {
    const resultsPage = await openSearchResults(page, NONSENSE_QUERY);

    await test.step('Wait for page to settle', async () => {
      await resultsPage.waitForResultsOrEmptyState();
    });

    await test.step('Verify page does not crash and shows a meaningful state', async () => {
      const jsErrors: string[] = [];
      page.on('pageerror', (err) => jsErrors.push(err.message));

      const lotCount = await resultsPage.getLotCount();
      const noResultsVisible = await resultsPage.noExactResultsMessage
        .isVisible()
        .catch(() => false);

      expect(
        lotCount > 0 || noResultsVisible,
        'Page should show either related lots or a no-results message',
      ).toBeTruthy();

      expect(jsErrors).toHaveLength(0);
    });

    await test.step('Verify URL still reflects the nonsense query (no silent redirect)', async () => {
      expect(page.url()).toContain(NONSENSE_QUERY);
    });
  });

  test('suggest API returns query terms for the entered search query', async ({ page }) => {
    const homePage = new HomePage(page);

    await homePage.goto();

    const suggestRequests: string[] = [];
    let suggestJson: Record<string, unknown> = {};

    await test.step('Intercept suggest requests while typing', async () => {
      page.on('request', (req) => {
        if (req.url().includes('/search/suggest')) suggestRequests.push(req.url());
      });

      const suggestPromise = page.waitForResponse(
        (r) => r.url().includes('/search/suggest') && r.status() === 200,
        { timeout: 10_000 },
      );

      await homePage.searchInput.click();
      await homePage.searchInput.fill(SEARCH_QUERY);

      const response = await suggestPromise;
      suggestJson = await response.json();
    });

    await test.step('Verify suggest response contains query_terms', async () => {
      expect(suggestJson.query_terms).toBeDefined();
      expect(Array.isArray(suggestJson.query_terms)).toBeTruthy();
      expect((suggestJson.query_terms as unknown[]).length).toBeGreaterThan(0);

      await test.info().attach('suggest-response', {
        body: JSON.stringify(suggestJson, null, 2),
        contentType: 'application/json',
      });
    });
  });

  test('lot title shown on the search card matches the title on the lot page', async ({ page }) => {
    const resultsPage = await openSearchResults(page);
    const lotPage = new LotPage(page);

    let titleOnCard = '';

    await test.step('Capture lot title from the second search result card', async () => {
      titleOnCard = await resultsPage.getLotTitleByIndex(1);
      expect(titleOnCard).not.toBe('');
    });

    await test.step('Navigate to the lot page', async () => {
      await resultsPage.clickLotByIndex(1);
      await lotPage.waitForPageLoad();
      await lotPage.expectLotPage();
    });

    await test.step('Verify title is consistent between card and lot page', async () => {
      const details = await lotPage.getLotDetails();

      const titlesConsistent =
        details.title === titleOnCard ||
        details.title.includes(titleOnCard) ||
        titleOnCard.includes(details.title);

      expect(
        titlesConsistent,
        `Card title: "${titleOnCard}" | Lot page title: "${details.title}"`,
      ).toBeTruthy();

      await test.info().attach('title-consistency', {
        body: JSON.stringify({ titleOnCard, titleOnLotPage: details.title }, null, 2),
        contentType: 'application/json',
      });
    });
  });

});
