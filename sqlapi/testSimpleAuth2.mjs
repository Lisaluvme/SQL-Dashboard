import axios from 'axios';
import dotenv from 'dotenv';

dotenv.config();

const ACCESS_KEY = process.env.API_ACCESS_KEY;
const SECRET_KEY = process.env.API_SECRET_KEY;
const HOST = ACCESS_KEY.split('/')[0];  // 53638dc6c7b9ca1c643df5233680c327.sql.my

console.log('=== Testing Simple Auth Methods ===');
console.log(`Host: ${HOST}\n`);

const tests = [
  {
    name: 'API Key in URL params',
    headers: {},
    url: `https://${HOST}/salesinvoice?offset=0&limit=10&access_key=${ACCESS_KEY}&secret_key=${SECRET_KEY}`
  },
  {
    name: 'x-api-key header only',
    headers: { 'x-api-key': ACCESS_KEY },
    url: `https://${HOST}/salesinvoice?offset=0&limit=10`
  },
  {
    name: 'Authorization: ApiKey',
    headers: { 'Authorization': `ApiKey ${ACCESS_KEY}` },
    url: `https://${HOST}/salesinvoice?offset=0&limit=10`
  },
  {
    name: 'Authorization: SQL',
    headers: { 'Authorization': `SQL ${ACCESS_KEY}:${SECRET_KEY}` },
    url: `https://${HOST}/salesinvoice?offset=0&limit=10`
  },
  {
    name: 'Basic Auth',
    headers: {
      'Authorization': 'Basic ' + Buffer.from(ACCESS_KEY + ':' + SECRET_KEY).toString('base64')
    },
    url: `https://${HOST}/salesinvoice?offset=0&limit=10`
  }
];

async function testAuth(name, headers, url) {
  try {
    console.log(`\n--- Testing: ${name} ---`);
    const response = await axios({
      method: 'GET',
      url,
      headers,
      timeout: 10000,
      httpsAgent: false
    });

    const isJson = typeof response.data === 'object';
    const isSuccess = response.status === 200 && isJson;

    if (isSuccess) {
      console.log(`✅ SUCCESS! Status: ${response.status}`);
      if (Array.isArray(response.data)) {
        console.log(`Found ${response.data.length} items`);
      } else if (response.data.data) {
        console.log(`Found data object with ${response.data.data.length || 'unknown'} items`);
      }
      console.log(`Sample:`, JSON.stringify(response.data).substring(0, 300));
    } else {
      console.log(`Status: ${response.status}`);
      console.log(`Response:`, typeof response.data === 'string' ? response.data.substring(0, 200) : JSON.stringify(response.data).substring(0, 200));
    }

    return { name, success: isSuccess };

  } catch (error) {
    const msg = error.response ? `Status ${error.response.status}` : error.message;
    console.log(`❌ Error: ${msg}`);
    return { name, success: false };
  }
}

async function runTests() {
  console.log('========================================\n');

  for (const test of tests) {
    await testAuth(test.name, test.headers, test.url);
    await new Promise(resolve => setTimeout(resolve, 1000));
  }

  console.log('\n========================================');
  console.log('Tests completed');
  process.exit(0);
}

runTests();
