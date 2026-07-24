# Design Document: Monthly Summary View

## Overview

Add a monthly summary view to the existing Expense Tracker that aggregates all transactions by calendar month, showing each month's total spending, transaction count, per-category breakdown, and a comparison to the user's configured budget limit. The view integrates seamlessly with the existing ledger aesthetic, uses the same vanilla JS/HTML/CSS stack, and requires no new dependencies beyond the already-loaded Chart.js library.

The feature introduces a tab-based navigation pattern (two tabs: "Transaksi" for the existing list view, "Ringkasan Bulanan" for the new monthly view) so users can toggle between detailed transaction history and a high-level monthly perspective without leaving the page.

---

## Architecture

```mermaid
graph TD
    A[app.js — state.transactions] --> B[groupByMonth]
    B --> C[MonthlySummary objects]
    C --> D[renderMonthlySummary]
    D --> E[Monthly accordion rows in DOM]
    D --> F[Bar chart via Chart.js]
    G[Tab buttons in index.html] --> H[switchView]
    H --> I{active tab}
    I -->|transactions| J[show transaction section]
    I -->|monthly| K[show monthly-summary section]
    K --> D
```

The existing `state`, `formatCurrency`, `formatDate`, and `escapeHtml` utilities are reused directly. No new storage keys are introduced — the monthly view is always derived live from `state.transactions`.

---

## Sequence Diagrams

### Switching to Monthly View

```mermaid
sequenceDiagram
    participant User
    participant DOM
    participant app.js

    User->>DOM: clicks "Ringkasan Bulanan" tab
    DOM->>app.js: switchView('monthly')
    app.js->>app.js: groupByMonth(state.transactions)
    app.js->>app.js: renderMonthlySummary(monthGroups)
    app.js->>DOM: inject month rows + update bar chart
    DOM-->>User: Monthly summary panel visible
```

### Expanding a Month Row

```mermaid
sequenceDiagram
    participant User
    participant DOM
    participant app.js

    User->>DOM: clicks month row header
    DOM->>app.js: toggleMonthDetail(monthKey)
    app.js->>DOM: toggle .expanded class on detail panel
    DOM-->>User: Category breakdown rows shown/hidden
```

---

## Components and Interfaces

### 1. Tab Navigator

**Purpose**: Toggle between the existing transaction list view and the new monthly summary view.

**HTML structure**:
```html
<div class="view-tabs" role="tablist">
  <button class="tab-button active" role="tab" data-view="transactions">Transaksi</button>
  <button class="tab-button"        role="tab" data-view="monthly">Ringkasan Bulanan</button>
</div>
```

**Responsibilities**:
- Apply `.active` class to the selected tab button
- Show/hide the corresponding content section (`#transactionSection`, `#monthlySummarySection`)
- Re-render the monthly summary whenever the monthly tab is activated (ensures freshness after new transactions are added)

---

### 2. `groupByMonth(transactions)` — Pure aggregation function

**Purpose**: Transform a flat array of transactions into a map keyed by `"YYYY-MM"`.

**Interface**:
```javascript
/**
 * @param {Array<{id:string, description:string, amount:number|string, category:string, date:string}>} transactions
 * @returns {Map<string, MonthlySummary>}  keys are "YYYY-MM", ordered newest-first
 */
function groupByMonth(transactions) { /* ... */ }
```

**`MonthlySummary` shape**:
```javascript
/**
 * @typedef {Object} MonthlySummary
 * @property {string}  monthKey      — "YYYY-MM"
 * @property {string}  label         — human-readable label, e.g. "Juni 2025"
 * @property {number}  total         — sum of all transaction amounts
 * @property {number}  count         — number of transactions
 * @property {Object.<string, number>} byCategory — category → total amount
 * @property {number}  budgetLimit   — snapshot of state.budget at render time (0 if unset)
 */
```

**Responsibilities**:
- Parse the `"YYYY-MM-DD"` date string to extract `"YYYY-MM"`
- Accumulate `total`, `count`, and `byCategory` for each month key
- Return a `Map` sorted by month key descending (most recent first)
- Skip transactions that fail `isValidTransaction` (mirrors existing guard in `loadTransactions`)

---

### 3. `renderMonthlySummary(monthGroups)` — DOM renderer

**Purpose**: Build and inject the monthly summary UI into `#monthlySummarySection`.

**Interface**:
```javascript
/**
 * @param {Map<string, MonthlySummary>} monthGroups
 * @returns {void}
 */
function renderMonthlySummary(monthGroups) { /* ... */ }
```

**Responsibilities**:
- Clear and rebuild `#monthlyList` from the map
- Render an empty-state message when the map is empty
- For each month: render a clickable header row with `monthKey`, `label`, `total`, `count`, budget badge
- Render a collapsible detail panel with per-category rows and a mini bar chart
- Attach click handlers for expand/collapse (delegated to `#monthlyList`)

---

### 4. `renderMonthlyBarChart(canvas, monthGroups)` — Chart renderer

**Purpose**: Draw a vertical bar chart showing total spending per month using Chart.js.

**Interface**:
```javascript
/**
 * @param {HTMLCanvasElement} canvas
 * @param {Map<string, MonthlySummary>} monthGroups
 * @returns {void}
 */
function renderMonthlyBarChart(canvas, monthGroups) { /* ... */ }
```

**Responsibilities**:
- Destroy previous chart instance if one exists (stored in `state.monthlyChart`)
- Use the same `ledgerPalette` colour array as the existing donut chart for visual consistency
- Display month labels on the x-axis, IDR-formatted totals on the y-axis tooltip
- Show a budget line (if `state.budget > 0`) as a horizontal annotation using a fake dataset of type `"line"`

---

### 5. `switchView(viewName)` — View controller

**Purpose**: Show the correct section and activate the correct tab button.

**Interface**:
```javascript
/**
 * @param {'transactions'|'monthly'} viewName
 * @returns {void}
 */
function switchView(viewName) { /* ... */ }
```

---

## Data Models

### Transaction (existing, unchanged)
```javascript
{
  id:          string,   // crypto.randomUUID()
  description: string,   // max 80 chars
  amount:      number,   // positive, IDR integer
  category:    string,   // must be in state.categories
  date:        string    // "YYYY-MM-DD"
}
```

### MonthlySummary (new, derived — never persisted)
```javascript
{
  monthKey:    string,              // "YYYY-MM"
  label:       string,              // "Juni 2025" via Intl.DateTimeFormat
  total:       number,              // sum of amounts for this month
  count:       number,              // transaction count
  byCategory:  { [category]: number }, // per-category totals
  budgetLimit: number               // state.budget snapshot (0 = unset)
}
```

**Validation Rules for derived data**:
- `total` must equal the sum of all `byCategory` values
- `count` must equal the number of transactions whose `date` starts with `monthKey`
- `label` is generated with `new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric" }).format(new Date(monthKey + "-01"))`

---

## Algorithmic Pseudocode

### groupByMonth Algorithm

```pascal
ALGORITHM groupByMonth(transactions)
INPUT:  transactions — array of transaction objects
OUTPUT: monthMap — Map<string, MonthlySummary>, sorted newest-first

BEGIN
  monthMap ← new Map()

  FOR EACH tx IN transactions DO
    IF NOT isValidTransaction(tx) THEN CONTINUE END IF

    monthKey ← tx.date.slice(0, 7)          // "YYYY-MM"

    IF monthKey NOT IN monthMap THEN
      label ← formatMonthLabel(monthKey)
      monthMap[monthKey] ← {
        monthKey, label,
        total: 0, count: 0,
        byCategory: {}
      }
    END IF

    entry ← monthMap[monthKey]
    entry.total      ← entry.total + Number(tx.amount)
    entry.count      ← entry.count + 1
    entry.byCategory[tx.category] ← (entry.byCategory[tx.category] || 0) + Number(tx.amount)
  END FOR

  // Sort descending by "YYYY-MM" key
  sortedEntries ← Array.from(monthMap.entries()).sort((a, b) => b[0].localeCompare(a[0]))
  RETURN new Map(sortedEntries)
END
```

**Preconditions**:
- `transactions` is a (possibly empty) array
- Each transaction passing `isValidTransaction` has a well-formed `"YYYY-MM-DD"` date string

**Postconditions**:
- Every returned `MonthlySummary.total` equals the arithmetic sum of matching transaction amounts
- Map is ordered newest month first
- Transactions failing validation are silently excluded

**Loop Invariant**:
- At the start of each iteration, `monthMap` contains correct aggregates for all previously processed valid transactions

---

### renderMonthlySummary Algorithm

```pascal
ALGORITHM renderMonthlySummary(monthGroups)
INPUT:  monthGroups — Map<string, MonthlySummary>
OUTPUT: side-effect — updates DOM node #monthlyList and triggers bar chart render

BEGIN
  monthlyList ← document.getElementById("monthlyList")
  monthlyList.innerHTML ← ""

  IF monthGroups.size = 0 THEN
    monthlyList.innerHTML ← EMPTY_STATE_HTML
    RETURN
  END IF

  FOR EACH (monthKey, summary) IN monthGroups DO
    budgetBadge ← buildBudgetBadge(summary.total, summary.budgetLimit)

    headerHTML ← buildMonthHeader(summary, budgetBadge)
    detailHTML ← buildMonthDetail(summary)

    monthlyList.innerHTML += headerHTML + detailHTML
  END FOR

  // Render bar chart
  canvas ← document.getElementById("monthlyBarChart")
  renderMonthlyBarChart(canvas, monthGroups)

  // Attach expand/collapse via event delegation (idempotent — listener added once at init)
END

PROCEDURE buildMonthHeader(summary, budgetBadge)
  RETURN article.month-row[data-month-key=summary.monthKey] containing:
    - span.month-label  → summary.label
    - span.month-total  → formatCurrency(summary.total)
    - span.month-count  → summary.count + " transaksi"
    - budgetBadge
    - span.expand-icon  → "▸" / "▾"
END PROCEDURE

PROCEDURE buildMonthDetail(summary)
  RETURN div.month-detail.hidden containing:
    FOR EACH (category, amount) IN summary.byCategory DO
      - div.category-row: category stamp + formatCurrency(amount)
    END FOR
END PROCEDURE

PROCEDURE buildBudgetBadge(total, budgetLimit)
  IF budgetLimit = 0 THEN RETURN ""
  IF total > budgetLimit THEN
    RETURN span.budget-badge.over → "Melebihi limit"
  ELSE
    percentage ← Math.round((total / budgetLimit) * 100)
    RETURN span.budget-badge.safe → percentage + "%"
  END IF
END PROCEDURE
```

---

### Key Functions with Formal Specifications

#### `groupByMonth(transactions)`

**Preconditions**:
- `Array.isArray(transactions)` is `true`
- Each element that passes `isValidTransaction` has `date` matching `/^\d{4}-\d{2}-\d{2}$/`

**Postconditions**:
- Return value is a `Map`
- For every `[key, summary]` in the result: `summary.total === Object.values(summary.byCategory).reduce((s,v) => s+v, 0)`
- Keys are in descending lexicographic order

**Loop Invariants**:
- All `byCategory` sub-totals sum to `total` for all entries processed so far

---

#### `renderMonthlySummary(monthGroups)`

**Preconditions**:
- `#monthlySummarySection` exists in the DOM
- `window.Chart` is available (loaded via CDN)

**Postconditions**:
- `#monthlyList` contains exactly `monthGroups.size` month header rows (or the empty-state element if size is 0)
- Previous chart instance is destroyed before a new one is created
- No stale data from a prior render remains in the DOM

---

#### `switchView(viewName)`

**Preconditions**:
- `viewName` is either `'transactions'` or `'monthly'`
- Both `#transactionSection` and `#monthlySummarySection` exist in the DOM

**Postconditions**:
- Exactly one content section has `display !== 'none'`
- Exactly one tab button carries the `active` class
- If `viewName === 'monthly'`, `renderMonthlySummary` is called with a freshly computed `groupByMonth` result

---

## Example Usage

```javascript
// Switching to the monthly view
switchView('monthly');
// → calls groupByMonth(state.transactions)
// → calls renderMonthlySummary(monthGroups)
// → #monthlySummarySection becomes visible

// Typical groupByMonth output (2 months of data)
const groups = groupByMonth([
  { id: '1', description: 'Makan siang', amount: 45000, category: 'Food', date: '2025-06-12' },
  { id: '2', description: 'GoJek',       amount: 15000, category: 'Transport', date: '2025-06-14' },
  { id: '3', description: 'Netflix',     amount: 65000, category: 'Fun', date: '2025-05-01' }
]);
// groups.get('2025-06') → { total: 60000, count: 2, byCategory: { Food: 45000, Transport: 15000 }, ... }
// groups.get('2025-05') → { total: 65000, count: 1, byCategory: { Fun: 65000 }, ... }

// Budget badge for a month that exceeds the limit
buildBudgetBadge(1_500_000, 1_000_000);
// → '<span class="budget-badge over">Melebihi limit</span>'

buildBudgetBadge(750_000, 1_000_000);
// → '<span class="budget-badge safe">75%</span>'
```

---

## Correctness Properties

- **Completeness**: For all valid transactions in `state.transactions`, there exists a corresponding month entry in the result of `groupByMonth`. No transaction is silently dropped unless it fails `isValidTransaction`.
- **Total consistency**: For every `MonthlySummary m`, `m.total === Object.values(m.byCategory).reduce((s, v) => s + v, 0)`.
- **Sort stability**: The map returned by `groupByMonth` iterates in strictly descending `"YYYY-MM"` order.
- **Idempotency of render**: Calling `renderMonthlySummary(groupByMonth(state.transactions))` any number of times produces the same DOM state, with no duplicated rows or stale data.
- **View exclusivity**: At any time, exactly one of `#transactionSection` and `#monthlySummarySection` is visible.
- **Chart lifecycle safety**: `state.monthlyChart` is always destroyed before a new Chart instance is created, preventing canvas context leaks.
- **Budget badge correctness**: `buildBudgetBadge(total, limit)` returns `""` when `limit === 0`, a `.safe` badge when `total <= limit`, and an `.over` badge when `total > limit`.

---

## Error Handling

### No transactions exist
- **Condition**: `state.transactions` is empty
- **Response**: `groupByMonth` returns an empty `Map`; `renderMonthlySummary` shows an empty-state message ("Belum ada data bulanan")
- **Recovery**: Automatically renders correctly once transactions are added and the user switches to the monthly tab

### Single month with no budget set
- **Condition**: `state.budget === 0`
- **Response**: Budget badge column is omitted; no percentage or "melebihi limit" label shown
- **Recovery**: When the user saves a budget limit and returns to the monthly view, budget badges appear

### Chart.js not yet loaded
- **Condition**: `window.Chart` is undefined (CDN deferred load, very slow connection)
- **Response**: `renderMonthlyBarChart` checks `if (!window.Chart) return;` and skips chart rendering (mirrors existing `renderChart` guard in app.js)
- **Recovery**: No crash; the rest of the summary renders normally

### Invalid transaction date
- **Condition**: A transaction has a malformed `date` value (edge case, normally guarded by form validation)
- **Response**: `isValidTransaction` catches this; `groupByMonth` skips the entry
- **Recovery**: The bad record is not counted in any month total

---

## Testing Strategy

### Unit Testing Approach

Since the project has no build tooling, tests can be written as plain assertions executed in the browser console or as a standalone `tests.js` file loaded in a test-only HTML page.

Key unit test cases for `groupByMonth`:
- Empty input array → returns empty `Map`
- Single transaction → one entry with correct `total`, `count`, `byCategory`
- Multiple transactions in the same month → correctly accumulated totals
- Transactions spanning two months → two separate entries, each with correct values
- Transaction failing `isValidTransaction` → excluded from output
- Map keys in descending order for three or more distinct months

Key unit test cases for `buildBudgetBadge`:
- `(500, 0)` → `""`
- `(500, 1000)` → contains `"safe"` and `"50%"`
- `(1100, 1000)` → contains `"over"` and `"Melebihi limit"`
- `(1000, 1000)` → exactly 100%, badge class is `"safe"` (not over)

### Property-Based Testing Approach

**Property Test Library**: Manual invariant checks (no external PBT library; project uses no npm)

Key properties to assert at runtime during development:
- `groupByMonth` total consistency: for every generated `MonthlySummary`, assert `sum(byCategory values) === total`
- `groupByMonth` count consistency: assert the number of matching transactions in the input equals `summary.count`
- `switchView` exclusivity: after calling `switchView(v)`, assert exactly one section is visible

### Integration Testing Approach

Manual smoke test checklist:
1. Add transactions across three different months → switch to monthly tab → verify three rows appear with correct labels and totals
2. Set a budget → verify the badge shows a percentage on under-budget months and "Melebihi limit" on over-budget months
3. Delete a transaction → switch to monthly tab → verify totals update correctly
4. Switch tabs repeatedly → verify no duplicate rows and no chart canvas errors in the console
5. Test with zero transactions → verify empty-state message appears
6. Test in dark mode → verify all new elements pick up CSS custom property colours correctly

---

## Performance Considerations

- `groupByMonth` runs in O(n) where n is the number of transactions — acceptable for the expected scale of personal expense tracking (hundreds to low thousands of transactions)
- The monthly summary is recomputed on every tab switch rather than cached, keeping the logic simple and always consistent with the current state
- Chart.js `destroy()` is called before re-rendering to prevent memory leaks from accumulating canvas contexts
- No additional network requests are made; all data is derived from `localStorage`

---

## Security Considerations

- All user-controlled strings (transaction descriptions, category names) rendered into monthly summary HTML must be passed through the existing `escapeHtml()` function to prevent XSS
- Month labels are generated from date strings via `Intl.DateTimeFormat` — not from raw user input — so they are inherently safe
- No new persistence keys are introduced; no new attack surface is added to `localStorage` handling

---

## Dependencies

| Dependency | Version | Source | Notes |
|---|---|---|---|
| Chart.js | 4.4.7 | CDN (already loaded) | Used for the monthly bar chart |
| IBM Plex Mono / IBM Plex Sans / Source Serif 4 | — | Google Fonts (already loaded) | No changes needed |

No new dependencies are required. The feature is implemented entirely in the existing `app.js`, `style.css`, and `index.html` files.
