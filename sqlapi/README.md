# SQL Accounting Dashboard

A real-time financial dashboard that connects to SQL.com.my RESTful API to display important accounting information including bank balance, account receivables, revenue, expenses, and profit metrics.

## Features

- **Real-time Financial Data**: Live connection to SQL.com.my RESTful API
- **Bank Balance Overview**: Track total balance from sales invoices and customer payments
- **Account Receivables**: Monitor outstanding invoices with aging breakdown
- **Financial Summary**: View revenue, expenses, and profit for current month
- **Interactive Charts**: Visual representation of financial data using Chart.js
- **Responsive Design**: Works seamlessly on desktop, tablet, and mobile devices
- **Auto-refresh**: Data updates automatically every 5 minutes
- **Error Handling**: Graceful fallback with informative notifications

## Technology Stack

- **Backend**: Node.js with Express.js
- **Frontend**: Vanilla JavaScript with Chart.js
- **API**: SQL.com.my RESTful API with AWS Signature Version 4 authentication
- **Styling**: Modern CSS with CSS Grid and Flexbox

## Prerequisites

- Node.js 18.0.0 or higher
- npm or yarn package manager
- SQL.com.my API credentials (Access Key and Secret Key)

## Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd sql-accounting-dashboard
```

2. Install dependencies:
```bash
npm install
```

3. Configure environment variables:
```bash
cp .env.example .env
```

4. Edit `.env` file with your API credentials:
```env
API_ACCESS_KEY=your_access_key_here
API_SECRET_KEY=your_secret_key_here
API_BASE_URL=https://api.sql.my
API_SERVICE=execute-api
API_REGION=ap-southeast-1
PORT=3000
```

## Getting API Credentials

To use this dashboard, you need SQL.com.my API credentials:

1. Contact SQL.com.my support at `support@sql.com.my` to request API access
2. You will receive:
   - AWSv4 AccessKey
   - AWSv4 SecretKey
3. Add these credentials to your `.env` file

For more information, visit: https://wiki.sql.com.my/wiki/Restful_API

## Usage

### Start the Server

```bash
npm start
```

The dashboard will be available at: `http://localhost:3000`

### Development Mode

For development with auto-restart on file changes:

```bash
npm run dev
```

### Test API Connection

Test your SQL.com.my API connection:

```bash
npm test
```

### Run Linter

Check for code quality issues:

```bash
npm run lint
```

Auto-fix linting issues:

```bash
npm run lint:fix
```

### Explore API Endpoints

```bash
npm run explore
```

## How the Application Works

### Architecture Overview

The dashboard follows a clean three-tier architecture:

1. **Frontend** (`/public`):
   - `index.html` - Dashboard structure and layout
   - `app.js` - Dashboard logic, data fetching, and UI updates
   - `styles.css` - Responsive styling with CSS Grid/Flexbox

2. **Backend** (`/src`):
   - `server.js` - Express.js server with API routes
   - `api/sqlApiClient.js` - Comprehensive SQL.com.my API client
   - `utils/auth.js` - AWS Signature Version 4 authentication

3. **API Integration**:
   - Uses SQL.com.my RESTful API with AWS SigV4 signing
   - Implements endpoints for sales, purchases, customers, stock, journals, and payments
   - Calculates derived metrics (bank balance, aging, profitability)

### Data Flow

```
Browser → Dashboard UI → Express Routes → SQL API Client → SQL.com.my API
                                    ↓
                          Data Processing & Calculation
                                    ↓
                          API Response → Frontend Display
```

### How to Use the Dashboard

1. **Launch the Dashboard**:
   - Run `npm start`
   - Open `http://localhost:3000` in your browser

2. **View Financial Metrics**:
   - **Bank Balance**: Shows net balance from sales invoices minus customer payments
   - **Account Receivables**: Outstanding invoices with overdue/current breakdown
   - **Revenue**: Current month sales with growth indicator vs previous month
   - **Expenses**: Current month purchase invoices
   - **Net Profit**: Revenue minus expenses with profit margin percentage

3. **Interactive Features**:
   - **Refresh Button**: Manually refresh all data (top-right corner)
   - **Auto-Refresh**: Data updates automatically every 5 minutes
   - **Hover Charts**: View exact amounts by hovering over chart bars
   - **Responsive Design**: Works on desktop, tablet, and mobile

4. **Understand the Aging Breakdown**:
   - **Current**: Invoices from the current period
   - **1-30 Days**: Outstanding 1-30 days
   - **31-60 Days**: Outstanding 31-60 days
   - **61-90 Days**: Outstanding 61-90 days
   - **90+ Days**: Overdue invoices (highlighted in red)

### API Endpoints Used

| Dashboard Metric | API Endpoint | Description |
|-----------------|--------------|-------------|
| Bank Balance | `/salesinvoice`, `/customerpayment` | Calculates from invoices and payments |
| Account Receivables | `/salesinvoice` | Analyzes outstanding invoices |
| Revenue | `/salesinvoice` | Filters by current month |
| Expenses | `/purchaseinvoice` | Filters by current month |
| API Version | `/version` | Displays SQL Accounting version |

### Error Handling

The dashboard handles errors gracefully:

- **API Connection Failed**: Shows error notification with details
- **Invalid Credentials**: Displays connection status as "Disconnected"
- **Data Unavailable**: Shows last known data with warning message
- **Network Timeout**: Displays informative error message

## Testing

### Manual Testing Checklist

- [ ] Server starts without errors (`npm start`)
- [ ] Dashboard loads in browser at `http://localhost:3000`
- [ ] All static assets load (HTML, CSS, JS)
- [ ] API version endpoint returns data (`/api/version`)
- [ ] Dashboard shows API status (Connected/Disconnected)
- [ ] Charts render correctly with sample data
- [ ] Refresh button triggers data reload
- [ ] Auto-refresh works every 5 minutes
- [ ] Responsive design works on mobile devices
- [ ] Error notifications display properly
- [ ] Linter passes with no errors (`npm run lint`)

### API Testing

Test individual API endpoints:

```bash
# Test server health
curl http://localhost:3000/health

# Test API version
curl http://localhost:3000/api/version

# Test bank balance endpoint
curl http://localhost:3000/api/bank-balance

# Test account receivables
curl http://localhost:3000/api/account-receivables

# Test financial summary
curl http://localhost:3000/api/financial-summary
```

## Dashboard Sections

### Key Financial Metrics

- **Bank Balance**: Current balance calculated from sales invoices minus customer payments
- **Account Receivables**: Total outstanding amount with overdue and current breakdown
- **Revenue**: Total sales for current month
- **Expenses**: Total purchase invoices for current month
- **Net Profit**: Revenue minus expenses with profit margin

### Financial Overview Chart

Interactive bar chart showing:
- Revenue
- Expenses
- Net Profit

### Aging Breakdown

Detailed aging analysis of account receivables:
- Current (0 days)
- 1-30 Days
- 31-60 Days
- 61-90 Days
- 90+ Days (overdue)

### API Information

- **API Status**: Connection status to SQL.com.my API
- **API Version**: Current version of SQL Accounting
- **Last Sync**: Timestamp of last data refresh

## API Implementation

The dashboard implements the SQL.com.my RESTful API following these patterns:

### Authentication

Uses AWS Signature Version 4 (SigV4) for secure API authentication:
- HMAC-SHA256 signature generation
- Canonical request signing
- Credential scope: `{date}/{region}/{service}/aws4_request`

### Endpoints Used

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/salesinvoice` | GET | Fetch sales invoices with pagination |
| `/salesinvoice/*?docno={docno}` | GET | Get single sales invoice with details |
| `/purchaseinvoice` | GET | Fetch purchase invoices with pagination |
| `/customerpayment` | GET | Fetch customer payments |
| `/version` | GET | Get API version information |

### Pagination

API supports pagination with `offset` and `limit` parameters:
- Maximum 50 records per request
- Default offset: 0
- Default limit: 50

Example:
```
GET /salesinvoice?offset=0&limit=50
GET /salesinvoice?offset=50&limit=50
```

### Data Processing

The dashboard processes API data to provide meaningful insights:

1. **Bank Balance Calculation**:
   ```javascript
   balance = total_sales_invoices - total_customer_payments
   ```

2. **Aging Analysis**:
   - Calculates days outstanding for each invoice
   - Categorizes into aging buckets
   - Identifies overdue amounts

3. **Financial Summary**:
   - Filters invoices by current month
   - Compares with previous month for growth analysis
   - Calculates profit margin

## Project Structure

```
sql-accounting-dashboard/
├── public/
│   ├── index.html          # Dashboard HTML structure
│   ├── app.js             # Frontend JavaScript logic
│   └── styles.css         # Dashboard styling
├── src/
│   ├── api/
│   │   ├── sqlApiClient.js    # Comprehensive SQL.com.my API client
│   │   └── apiExplorer.js    # API exploration tool
│   └── utils/
│       └── auth.js            # AWS SigV4 authentication utilities
├── server.js                 # Express.js server
├── package.json              # Project dependencies
├── .env                     # Environment variables (not in git)
└── README.md                # This file
```

## API Client Features

The `SQLAccountingAPI` class in `src/api/sqlApiClient.js` provides comprehensive methods:

### Sales Invoices
- `getSalesInvoices(offset, limit)` - List with pagination
- `getSalesInvoice(docno)` - Get single invoice
- `getSalesInvoiceDetail(docno)` - Get invoice with details
- `createSalesInvoice(payload)` - Create new invoice
- `updateSalesInvoice(dockey, payload)` - Update existing
- `deleteSalesInvoice(dockey)` - Delete invoice
- `getSalesInvoicePDF(dockey, reportName)` - Generate PDF

### Purchase Invoices
- `getPurchaseInvoices(offset, limit)` - List with pagination
- `getPurchaseInvoice(docno, code)` - Get single invoice
- `createPurchaseInvoice(payload)` - Create new invoice
- `updatePurchaseInvoice(dockey, payload)` - Update existing
- `deletePurchaseInvoice(dockey)` - Delete invoice
- `getPurchaseInvoicePDF(dockey, reportName)` - Generate PDF

### Customers
- `getCustomers(offset, limit)` - List with pagination
- `getCustomer(code)` - Get single customer
- `createCustomer(payload)` - Create new customer
- `updateCustomer(code, payload)` - Update existing
- `deleteCustomer(code)` - Delete customer

### Stock Items
- `getStockItems(offset, limit)` - List with pagination
- `getStockItem(code)` - Get single item
- `createStockItem(payload)` - Create new item
- `updateStockItem(dockey, payload)` - Update existing
- `deleteStockItem(dockey)` - Delete item

### Journal Entries
- `getJournalEntries(offset, limit)` - List with pagination
- `getJournalEntry(docno)` - Get single entry
- `createJournalEntry(payload)` - Create new entry
- `updateJournalEntry(dockey, payload)` - Update existing
- `deleteJournalEntry(dockey)` - Delete entry

### Payment Vouchers
- `getPaymentVouchers(offset, limit)` - List with pagination
- `getPaymentVoucher(docno)` - Get single voucher
- `createPaymentVoucher(payload)` - Create new voucher
- `updatePaymentVoucher(dockey, payload)` - Update existing
- `deletePaymentVoucher(dockey)` - Delete voucher

### Customer Payments
- `getCustomerPayments(offset, limit)` - List with pagination
- `getCustomerPayment(docno)` - Get single payment
- `createCustomerPayment(payload)` - Create new payment
- `updateCustomerPayment(dockey, payload)` - Update existing
- `deleteCustomerPayment(dockey)` - Delete payment

### Stock Transfers
- `getStockTransfers(offset, limit)` - List with pagination
- `getStockTransfer(docno)` - Get single transfer
- `createStockTransfer(payload)` - Create new transfer
- `updateStockTransfer(dockey, payload)` - Update existing
- `deleteStockTransfer(dockey)` - Delete transfer

### Stock Received
- `getStockReceived(offset, limit)` - List with pagination
- `getStockReceived(docno)` - Get single received
- `createStockReceived(payload)` - Create new received
- `updateStockReceived(dockey, payload)` - Update existing
- `deleteStockReceived(dockey)` - Delete received

### Dashboard Methods
- `getBankBalance()` - Calculate bank balance
- `getAccountReceivables()` - Get receivables with aging
- `getFinancialSummary()` - Get financial summary
- `getVersion()` - Get API version

## Error Handling

The dashboard includes comprehensive error handling:

1. **API Connection Errors**: Displays error notification with details
2. **Data Validation**: Validates API response structure
3. **Graceful Degradation**: Shows last known data if API is unavailable
4. **User Feedback**: Clear error messages and warnings

## Security Considerations

- **Credentials**: Never commit `.env` file to version control
- **HTTPS**: All API requests use HTTPS
- **Authentication**: AWS SigV4 ensures secure API access
- **Input Validation**: All user inputs are validated
- **CORS**: Properly configured for cross-origin requests

## Browser Support

- Chrome/Edge 90+
- Firefox 88+
- Safari 14+
- Opera 76+

## Troubleshooting

### API Connection Issues

If you see "Disconnected" status:

1. Verify API credentials in `.env` file
2. Check internet connection
3. Ensure SQL.com.my API is accessible
4. Check firewall settings

### Data Not Loading

If dashboard shows loading indefinitely:

1. Open browser console (F12) for error messages
2. Check server logs for API errors
3. Verify API credentials are correct
4. Test API connection: `npm test`

### SSL Certificate Errors

If you encounter SSL certificate errors:

- The dashboard uses `rejectUnauthorized: false` for development
- For production, ensure proper SSL certificates are configured

## Development

### Adding New Metrics

To add a new financial metric:

1. Add API method in `src/api/sqlApiClient.js`
2. Add server route in `server.js`
3. Update frontend in `public/app.js`
4. Add UI elements in `public/index.html`
5. Style elements in `public/styles.css`

### Customizing Charts

Chart.js configuration is in `public/app.js`:

```javascript
this.chart = new Chart(ctx, {
  type: 'bar',
  data: { ... },
  options: { ... }
});
```

## API Documentation

For detailed API documentation, visit:
- https://wiki.sql.com.my/wiki/Restful_API
- Postman Collection: https://download.sql.com.my/customer/Fairy/APICollection.zip

## Support

For issues related to:
- **Dashboard**: Check this repository's issues
- **SQL.com.my API**: Contact `support@sql.com.my`
- **API Access**: Request credentials from SQL.com.my

## License

MIT License - feel free to use this dashboard for your own projects.

## Acknowledgments

- SQL.com.my for providing the RESTful API
- Chart.js for the charting library
- Express.js for the backend framework

## Changelog

### Version 1.0.0 (2025-01-20)
- Initial release
- Complete SQL.com.my API integration
- AWS SigV4 authentication
- Dashboard with key financial metrics
- Interactive charts
- Responsive design
- Auto-refresh functionality
