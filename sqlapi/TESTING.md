# SQL Accounting Dashboard - Testing Guide

This document provides comprehensive testing instructions for the SQL Accounting Dashboard.

## Prerequisites

Before testing, ensure:
- Node.js 18+ is installed
- All dependencies are installed (`npm install`)
- SQL.com.my API credentials are configured in `.env` (optional for UI testing)

## Automated Testing

### Run Linter

Check code quality and catch potential issues:

```bash
npm run lint
```

Expected output: No errors or warnings (clean pass)

### Auto-fix Linting Issues

```bash
npm run lint:fix
```

### Test API Connection

```bash
npm test
```

This runs `testConnection.js` and verifies:
- Environment variables are loaded
- API client initializes correctly
- Connection to SQL.com.my API succeeds (with valid credentials)

## Manual Testing

### 1. Server Startup Test

**Steps:**
1. Run `npm start`
2. Verify server starts successfully
3. Check for the startup message:

```
========================================
SQL Accounting Dashboard Server
========================================
Server running on http://localhost:3000
API Base URL: https://api.sql.my
Service: execute-api
Region: ap-southeast-1
========================================
```

**Expected Result:** Server starts without errors on port 3000

---

### 2. Health Check Test

**Steps:**
1. Open terminal or browser
2. Run: `curl http://localhost:3000/health`

**Expected Result:**
```json
{"status":"ok","timestamp":"2025-01-21T..."}
```

---

### 3. Dashboard Load Test

**Steps:**
1. Open browser
2. Navigate to `http://localhost:3000`
3. Verify page loads completely

**Expected Result:**
- Page title displays: "SQL Accounting Dashboard"
- All sections visible:
  - Header with refresh button
  - Key Financial Metrics (5 cards)
  - Financial Overview chart
  - Aging Breakdown section
  - API Information section
  - Footer
- No console errors
- Loading spinner shows briefly then disappears

---

### 4. Static Assets Test

**Steps:**
1. Open browser DevTools (F12)
2. Go to Network tab
3. Reload page
4. Check all resources loaded

**Expected Result:**
- ✓ `index.html` - 200 OK
- ✓ `styles.css` - 200 OK
- ✓ `app.js` - 200 OK
- ✓ Chart.js CDN - 200 OK

---

### 5. API Endpoints Test

#### Test 5.1: API Version

```bash
curl http://localhost:3000/api/version
```

**Expected Result (with valid credentials):**
```json
{
  "version": "2.0.0.0",
  "timestamp": "..."
}
```

**Expected Result (without credentials):**
```json
{
  "error": "Failed to fetch API version",
  "message": "..."
}
```

#### Test 5.2: Bank Balance

```bash
curl http://localhost:3000/api/bank-balance
```

**Expected Result:**
```json
{
  "totalSales": 0,
  "totalPayments": 0,
  "balance": 0,
  "currency": "MYR",
  "lastUpdated": "...",
  "salesCount": 0,
  "paymentCount": 0
}
```

#### Test 5.3: Account Receivables

```bash
curl http://localhost:3000/api/account-receivables
```

**Expected Result:**
```json
{
  "total": 0,
  "overdue": 0,
  "current": 0,
  "aging": {
    "current": 0,
    "days1_30": 0,
    "days31_60": 0,
    "days61_90": 0,
    "days91_plus": 0
  },
  "count": 0
}
```

#### Test 5.4: Financial Summary

```bash
curl http://localhost:3000/api/financial-summary
```

**Expected Result:**
```json
{
  "revenue": 0,
  "expenses": 0,
  "profit": 0,
  "period": "current_month",
  "previousRevenue": 0
}
```

---

### 6. UI Functionality Test

#### Test 6.1: Refresh Button

**Steps:**
1. Load dashboard in browser
2. Click "Refresh Data" button in header
3. Observe loading spinner
4. Verify data updates

**Expected Result:**
- Loading overlay appears
- Spinner animates
- Data refreshes (or error notification if API unavailable)
- Loading overlay disappears

#### Test 6.2: Auto-Refresh

**Steps:**
1. Load dashboard
2. Wait 5 minutes
3. Observe automatic refresh

**Expected Result:**
- Data automatically refreshes every 5 minutes
- No page reload required
- Loading spinner shows briefly

#### Test 6.3: Chart Interaction

**Steps:**
1. Scroll to Financial Overview chart
2. Hover over each bar
3. Observe tooltip

**Expected Result:**
- Tooltips display exact amounts
- Format: "Financial Summary: RM X,XXX.XX"
- Bars highlight on hover

#### Test 6.4: Error Notifications

**Steps:**
1. Start server without valid API credentials
2. Load dashboard
3. Observe error handling

**Expected Result:**
- API Status shows "Disconnected"
- Error notifications appear (yellow warning)
- Dashboard still displays UI elements
- No console crashes

---

### 7. Responsive Design Test

**Test on different screen sizes:**

#### Desktop (1920x1080)
- All metric cards in one row (or 2-3 rows depending on width)
- Chart displays at full height (400px)
- Aging breakdown in single row

#### Tablet (768x1024)
- Metric cards wrap to 2 columns
- Chart scales appropriately
- Aging breakdown wraps to 2 columns

#### Mobile (375x667)
- Metric cards stack vertically (1 column)
- Chart height reduces to 300px
- All sections stack vertically
- Header remains sticky at top
- Notifications span full width

**Steps:**
1. Open browser DevTools
2. Enable device emulation
3. Test each viewport size
4. Verify layout adapts correctly

---

### 8. Browser Compatibility Test

Test in multiple browsers:

| Browser | Version | Status |
|---------|---------|--------|
| Chrome | 90+ | ✓ Supported |
| Firefox | 88+ | ✓ Supported |
| Safari | 14+ | ✓ Supported |
| Edge | 90+ | ✓ Supported |
| Opera | 76+ | ✓ Supported |

**Steps:**
1. Open dashboard in each browser
2. Verify all features work
3. Check for console errors
4. Test responsive design

---

### 9. Performance Test

#### Test 9.1: Initial Load Time

**Steps:**
1. Clear browser cache
2. Open DevTools Network tab
3. Load dashboard
4. Measure time to interactive

**Expected Result:** < 3 seconds

#### Test 9.2: API Response Time

**Steps:**
1. Open DevTools Network tab
2. Trigger data refresh
3. Measure API response times

**Expected Result:** < 2 seconds per endpoint

#### Test 9.3: Memory Usage

**Steps:**
1. Open DevTools Performance/Memory tab
2. Load dashboard
3. Monitor memory over 5 minutes
4. Check for memory leaks

**Expected Result:** Stable memory usage, no leaks

---

### 10. Accessibility Test

**Steps:**
1. Navigate using keyboard only (Tab)
2. Verify focus indicators visible
3. Test with screen reader (if available)
4. Check color contrast

**Expected Result:**
- All buttons accessible via keyboard
- Focus indicators clearly visible
- Sufficient color contrast (WCAG AA)
- Semantic HTML structure

---

## Integration Testing

### Test with Real SQL.com.my API

**Prerequisites:** Valid API credentials in `.env`

**Steps:**
1. Configure `.env` with valid credentials
2. Restart server
3. Load dashboard
4. Verify all metrics display real data

**Expected Result:**
- Bank Balance shows actual balance
- Account Receivables shows outstanding invoices
- Revenue shows current month sales
- Expenses show current month purchases
- Profit calculates correctly
- Aging breakdown populated
- Charts display real data
- API Status shows "Connected"

---

## Error Scenario Testing

### Test 1: Invalid API Credentials

**Steps:**
1. Set invalid credentials in `.env`
2. Restart server
3. Load dashboard

**Expected Result:**
- API Status: "Disconnected"
- Error notification displays
- Dashboard remains functional
- No crashes or hangs

### Test 2: Network Timeout

**Steps:**
1. Throttle network to offline in DevTools
2. Trigger refresh
3. Observe behavior

**Expected Result:**
- Appropriate error message
- Graceful degradation
- No infinite loading

### Test 3: Malformed API Response

**Steps:**
1. Mock server to return invalid JSON
2. Load dashboard
3. Check error handling

**Expected Result:**
- Error notification shown
- Dashboard doesn't crash
- Last known data preserved (if available)

---

## Continuous Monitoring

### Production Health Checks

Set up automated monitoring:

```bash
# Check every minute
*/1 * * * * curl http://localhost:3000/health

# Alert if not responding
if ! curl -f http://localhost:3000/health; then
  echo "Dashboard is down!" | mail -s "Alert" admin@example.com
fi
```

---

## Test Results Summary

Record test results in this table:

| Test | Date | Tester | Result | Notes |
|------|------|--------|--------|-------|
| Linter | | | ☐ Pass ☐ Fail | |
| Server Startup | | | ☐ Pass ☐ Fail | |
| Health Check | | | ☐ Pass ☐ Fail | |
| Dashboard Load | | | ☐ Pass ☐ Fail | |
| Static Assets | | | ☐ Pass ☐ Fail | |
| API Endpoints | | | ☐ Pass ☐ Fail | |
| UI Functionality | | | ☐ Pass ☐ Fail | |
| Responsive Design | | | ☐ Pass ☐ Fail | |
| Browser Compatibility | | | ☐ Pass ☐ Fail | |
| Performance | | | ☐ Pass ☐ Fail | |
| Integration (Real API) | | | ☐ Pass ☐ Fail | |

---

## Bug Reporting

If you find issues during testing:

1. Document the steps to reproduce
2. Record browser and version
3. Include console errors
4. Note expected vs actual behavior
5. Create issue in repository

---

## Next Steps

After testing:
1. Fix any identified issues
2. Re-test to verify fixes
3. Update documentation as needed
4. Deploy to production
