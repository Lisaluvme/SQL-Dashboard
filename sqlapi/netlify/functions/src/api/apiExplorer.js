const SQLApiClient = require('./sqlApiClient');

class APIExplorer {
  constructor() {
    this.client = new SQLApiClient();
    this.endpoints = [
      { name: 'Get Company Info', path: '/api/Company/GetInfo', description: 'Retrieve company information' },
      { name: 'Get Bank Accounts', path: '/api/Account/GetBankAccount', description: 'Retrieve all bank accounts' },
      { name: 'Get Customer List', path: '/api/Customer/GetCustomerList', description: 'Retrieve all customers' },
      { name: 'Get Supplier List', path: '/api/Supplier/GetSupplierList', description: 'Retrieve all suppliers' },
      { name: 'Get Aging', path: '/api/Sales/GetAging', description: 'Retrieve aging report for receivables' },
      { name: 'Get Sales List', path: '/api/Sales/GetSalesList', description: 'Retrieve all sales invoices' },
      { name: 'Get Sales by Period', path: '/api/Sales/GetSalesByPeriod', description: 'Retrieve sales by period', params: { period: '2026-01' } },
      { name: 'Get Purchase List', path: '/api/Purchase/GetPurchaseList', description: 'Retrieve all purchase invoices' },
      { name: 'Get GL Accounts', path: '/api/Account/GetGLAccount', description: 'Retrieve general ledger accounts' },
      { name: 'Get Journal Entries', path: '/api/Journal/GetJournalEntry', description: 'Retrieve journal entries' },
      { name: 'Get Inventory List', path: '/api/Inventory/GetItemList', description: 'Retrieve inventory items' },
      { name: 'Get Tax List', path: '/api/Tax/GetTaxList', description: 'Retrieve tax codes' },
      { name: 'Get Expense List', path: '/api/Expense/GetExpenseList', description: 'Retrieve expense list' },
      { name: 'Get Expense by Period', path: '/api/Expense/GetExpenseByPeriod', description: 'Retrieve expenses by period', params: { period: '2026-01' } },
      { name: 'Get Trial Balance', path: '/api/Report/GetTrialBalance', description: 'Retrieve trial balance' },
      { name: 'Get Balance Sheet', path: '/api/Report/GetBalanceSheet', description: 'Retrieve balance sheet' },
      { name: 'Get Profit Loss', path: '/api/Report/GetProfitLoss', description: 'Retrieve profit & loss statement' },
      { name: 'Get Cash Flow', path: '/api/Report/GetCashFlow', description: 'Retrieve cash flow statement' },
      { name: 'Get Aged Receivables', path: '/api/Report/GetAgedReceivables', description: 'Retrieve aged receivables report' },
      { name: 'Get Aged Payables', path: '/api/Report/GetAgedPayables', description: 'Retrieve aged payables report' }
    ];
  }

  async testEndpoint(endpoint) {
    try {
      const params = endpoint.params ? '?' + Object.keys(endpoint.params).map(key => `${key}=${encodeURIComponent(endpoint.params[key])}`).join('&') : '';
      const response = await this.client.makeRequest(endpoint.path + params);

      return {
        success: true,
        data: response,
        endpoint: endpoint.path,
        description: endpoint.description
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
        endpoint: endpoint.path,
        description: endpoint.description
      };
    }
  }

  async testAllEndpoints() {
    const results = [];

    for (const endpoint of this.endpoints) {
      console.log(`Testing: ${endpoint.name} - ${endpoint.path}`);
      const result = await this.testEndpoint(endpoint);
      results.push({
        ...endpoint,
        ...result
      });

      // Add delay between requests to avoid overwhelming the API
      await new Promise(resolve => setTimeout(resolve, 500));
    }

    return results;
  }

  async exploreBasicEndpoints() {
    // Test a few key endpoints to understand the data structure
    const basicEndpoints = [
      { name: 'Company Info', path: '/api/Company/GetInfo', description: 'Retrieve company information' },
      { name: 'Bank Accounts', path: '/api/Account/GetBankAccount', description: 'Retrieve bank accounts' },
      { name: 'Customer List', path: '/api/Customer/GetCustomerList', description: 'Retrieve customers' },
      { name: 'Aging Report', path: '/api/Sales/GetAging', description: 'Retrieve aging report' },
      { name: 'Sales List', path: '/api/Sales/GetSalesList', description: 'Retrieve sales invoices' },
      { name: 'GL Accounts', path: '/api/Account/GetGLAccount', description: 'Retrieve GL accounts' }
    ];

    const results = [];

    for (const endpoint of basicEndpoints) {
      console.log(`Testing: ${endpoint.name} - ${endpoint.path}`);
      const result = await this.testEndpoint(endpoint);
      results.push({
        ...endpoint,
        ...result
      });

      // Add delay between requests
      await new Promise(resolve => setTimeout(resolve, 500));
    }

    return results;
  }

  generateReport(results) {
    let report = '# SQL API Exploration Report\n\n';
    report += `Generated: ${new Date().toISOString()}\n\n`;

    const successful = results.filter(r => r.success);
    const failed = results.filter(r => !r.success);

    report += '## Summary\n';
    report += `- Total endpoints tested: ${results.length}\n`;
    report += `- Successful: ${successful.length}\n`;
    report += `- Failed: ${failed.length}\n\n`;

    report += '## Successful Endpoints\n\n';
    for (const result of successful) {
      report += `### ${result.name}\n`;
      report += `- **Endpoint**: ${result.endpoint}\n`;
      report += `- **Description**: ${result.description}\n`;

      if (result.data) {
        const dataStr = JSON.stringify(result.data, null, 2);
        const preview = dataStr.length > 500 ? dataStr.substring(0, 500) + '...' : dataStr;
        report += `- **Data Preview**: \`\`\`json\n${preview}\n\`\`\`\n`;
      }

      report += '\n';
    }

    report += '## Failed Endpoints\n\n';
    for (const result of failed) {
      report += `### ${result.name}\n`;
      report += `- **Endpoint**: ${result.endpoint}\n`;
      report += `- **Description**: ${result.description}\n`;
      report += `- **Error**: ${result.error}\n\n`;
    }

    return report;
  }
}

module.exports = APIExplorer;
