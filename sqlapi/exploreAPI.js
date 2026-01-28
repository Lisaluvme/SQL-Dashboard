require('dotenv').config();
const APIExplorer = require('./src/api/apiExplorer');
const fs = require('fs');

async function exploreAPI() {
  console.log('Starting SQL API exploration...');

  const explorer = new APIExplorer();

  try {
    console.log('Testing basic endpoints to understand data structure...');
    const basicResults = await explorer.exploreBasicEndpoints();

    console.log('\n=== BASIC ENDPOINTS RESULTS ===\n');
    for (const result of basicResults) {
      console.log(`\n${result.name} (${result.path}):`);
      if (result.success) {
        console.log('✅ SUCCESS');
        if (result.data) {
          console.log('Data structure:');
          console.log(JSON.stringify(result.data, null, 2).substring(0, 1000));
          if (JSON.stringify(result.data).length > 1000) {
            console.log('... (truncated)');
          }
        }
      } else {
        console.log('❌ FAILED');
        console.log(`Error: ${result.error}`);
      }
    }

    // Generate report
    const report = explorer.generateReport(basicResults);
    fs.writeFileSync('api_exploration_report.md', report);
    console.log('\nReport saved to api_exploration_report.md');

    // Test a few more specific endpoints based on initial results
    console.log('\nTesting additional endpoints...');
    const additionalEndpoints = [
      { name: 'Get Sales by Current Month', path: '/api/Sales/GetSalesByPeriod', params: { period: '2026-01' }, description: 'Retrieve sales for current month' },
      { name: 'Get Expense by Current Month', path: '/api/Expense/GetExpenseByPeriod', params: { period: '2026-01' }, description: 'Retrieve expenses for current month' },
      { name: 'Get Trial Balance', path: '/api/Report/GetTrialBalance', description: 'Retrieve trial balance' }
    ];

    for (const endpoint of additionalEndpoints) {
      console.log(`\nTesting: ${endpoint.name} - ${endpoint.path}`);
      const result = await explorer.testEndpoint(endpoint);

      if (result.success) {
        console.log('✅ SUCCESS');
        if (result.data) {
          console.log('Data structure:');
          console.log(JSON.stringify(result.data, null, 2).substring(0, 1000));
          if (JSON.stringify(result.data).length > 1000) {
            console.log('... (truncated)');
          }
        }
      } else {
        console.log('❌ FAILED');
        console.log(`Error: ${result.error}`);
      }

      // Add delay between requests
      await new Promise(resolve => setTimeout(resolve, 500));
    }

  } catch (error) {
    console.error('Error during API exploration:', error);
  }
}

exploreAPI();
