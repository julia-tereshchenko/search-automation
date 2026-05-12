# Search Automation Assignment

Playwright + TypeScript test suite covering marketplace search and lot detail flows.

## Setup

Install dependencies:

```bash
npm install
```

Install Playwright browsers:

```bash
npx playwright install chromium
```

## Run Tests

Run all tests:

```bash
npm test
```

Run tests in headed mode:

```bash
npm run test:headed
```

Run tests in debug mode:

```bash
npm run test:debug
```

Open Playwright HTML report:

```bash
npm run report
```

## Test Coverage

### Main Assignment Flow

The primary scenario follows the requested assignment flow:

- search for `train`
- open the second lot from search results
- verify the lot page
- extract and print:
  - lot title
  - favorites counter
  - current bid

### Additional Exploratory Scenarios

Additional scenarios implemented after exploratory testing:

- search submission via click and Enter key
- handling leading/trailing spaces in the search query
- direct navigation to search results via URL
- handling nonsense/non-existing queries
- validating search suggestions through API responses
- validating title consistency between the search result card and the lot details page

## Test Strategy

The suite focuses on public user-facing search flows.

Because marketplace content changes dynamically, the tests validate:
- navigation
- visibility of core elements
- title consistency
- search behavior

instead of hardcoded marketplace values.

The framework was intentionally kept lightweight for the scope of the assignment, while still following a maintainable Page Object Model structure.

## AI Usage Disclosure

AI tools were used selectively for exploratory test brainstorming, documentation refinement, and implementation assistance during development.

All test design decisions, locator strategy, debugging, framework structure, and final implementation were reviewed and adjusted manually.