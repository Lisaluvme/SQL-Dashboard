import SQLAccountingAPI from './src/api/sqlApiClient.js';

console.log('=== DIRECT API CLIENT TEST ===\n');
console.log('Testing API client directly against api.sql.my');
console.log('Bypassing local server\n');

const api = new SQLAccountingAPI();

async function runTests() {
  try {
    console.log('1. Testing /customer endpoint...');
    const customers = await api.getCustomers(0, 5);
    console.log(`   SUCCESS: Got ${customers.pagination?.count || 0} customers`);
    if (customers.data?.[0]) {
      console.log(`   First customer: ${customers.data[0].companyname}\n`);
    }

    console.log('2. Testing /salesinvoice endpoint...');
    const invoices = await api.getSalesInvoices(0, 5);
    console.log(`   SUCCESS: Got ${invoices.pagination?.count || 0} invoices`);
    if (invoices.data?.[0]) {
      console.log(`   First invoice: ${invoices.data[0].docno} - ${invoices.data[0].companyname}\n`);
    }

    console.log('3. Testing /agent endpoint...');
    const agents = await api.getAgents(0, 5);
    console.log(`   SUCCESS: Got ${agents.pagination?.count || 0} agents\n`);

    console.log('4. Testing /stockitem endpoint...');
    const stock = await api.getStockItems(0, 5);
    console.log(`   SUCCESS: Got ${stock.pagination?.count || 0} stock items\n`);

    console.log('=== ALL TESTS PASSED ===');
    console.log('API authentication is WORKING correctly');
    console.log('Direct connection to api.sql.my successful!');
    process.exit(0);

  } catch (error) {
    console.error('=== TEST FAILED ===');
    console.error('Error:', error.message);
    if (error.response?.data) {
      console.error('Response:', error.response.data);
    }
    process.exit(1);
  }
}

runTests();
