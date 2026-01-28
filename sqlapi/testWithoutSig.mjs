import https from 'https';
import dotenv from 'dotenv';

dotenv.config();

const ACCESS_KEY = process.env.API_ACCESS_KEY;
const SECRET_KEY = process.env.API_SECRET_KEY;
const HOST = '53638dc6c7b9ca1c643df5233680c327.sql.my';

// Test 1: No authentication at all
async function testNoAuth() {
  console.log('\n=== Test 1: No Authentication ===');

  return new Promise((resolve) => {
    const options = {
      hostname: HOST,
      port: 443,
      path: '/salesinvoice?limit=10&offset=0',
      method: 'GET',
      headers: {}
    };

    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', (c) => { data += c; });
      res.on('end', () => {
        console.log(`Status: ${res.statusCode}`);
        if (data.includes('{')) {
          console.log(`Response: ${data.substring(0, 300)}`);
        }
        resolve();
      });
    });

    req.on('error', (e) => { console.log(`Error: ${e.message}`); resolve(); });
    req.setTimeout(5000, () => { req.destroy(); resolve(); });
    req.end();
  });
}

// Test 2: Basic auth with access key
async function testBasicAuth() {
  console.log('\n=== Test 2: Basic Auth ===');

  return new Promise((resolve) => {
    const auth = 'Basic ' + Buffer.from(ACCESS_KEY + ':' + SECRET_KEY).toString('base64');
    const options = {
      hostname: HOST,
      port: 443,
      path: '/salesinvoice?limit=10&offset=0',
      method: 'GET',
      headers: { 'Authorization': auth }
    };

    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', (c) => { data += c; });
      res.on('end', () => {
        console.log(`Status: ${res.statusCode}`);
        if (data.includes('{') || data.includes('[')) {
          console.log(`✅ Got JSON!`);
          console.log(`${data.substring(0, 500)}`);
        }
        resolve();
      });
    });

    req.on('error', (e) => { console.log(`Error: ${e.message}`); resolve(); });
    req.setTimeout(5000, () => { req.destroy(); resolve(); });
    req.end();
  });
}

// Test 3: API key header only
async function testAPIKey() {
  console.log('\n=== Test 3: API Key Header ===');

  return new Promise((resolve) => {
    const options = {
      hostname: HOST,
      port: 443,
      path: '/salesinvoice?limit=10&offset=0',
      method: 'GET',
      headers: {
        'x-api-key': ACCESS_KEY,
        'x-api-secret': SECRET_KEY
      }
    };

    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', (c) => { data += c; });
      res.on('end', () => {
        console.log(`Status: ${res.statusCode}`);
        if (data.includes('{') || data.includes('[')) {
          console.log(`✅ Got JSON!`);
          console.log(`${data.substring(0, 500)}`);
        }
        resolve();
      });
    });

    req.on('error', (e) => { console.log(`Error: ${e.message}`); resolve(); });
    req.setTimeout(5000, () => { req.destroy(); resolve(); });
    req.end();
  });
}

// Test 4: Query parameter auth
async function testQueryParamAuth() {
  console.log('\n=== Test 4: Query Parameter Auth ===');

  return new Promise((resolve) => {
    const options = {
      hostname: HOST,
      port: 443,
      path: `/salesinvoice?limit=10&offset=0&api_key=${encodeURIComponent(ACCESS_KEY)}&api_secret=${encodeURIComponent(SECRET_KEY)}`,
      method: 'GET',
      headers: {}
    };

    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', (c) => { data += c; });
      res.on('end', () => {
        console.log(`Status: ${res.statusCode}`);
        if (data.includes('{') || data.includes('[')) {
          console.log(`✅ Got JSON!`);
          console.log(`${data.substring(0, 500)}`);
        }
        resolve();
      });
    });

    req.on('error', (e) => { console.log(`Error: ${e.message}`); resolve(); });
    req.setTimeout(5000, () => { req.destroy(); resolve(); });
    req.end();
  });
}

async function runTests() {
  await testNoAuth();
  await testBasicAuth();
  await testAPIKey();
  await testQueryParamAuth();
  process.exit(0);
}

runTests();
