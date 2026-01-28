require('dotenv').config();
const https = require('https');

// Test basic connectivity to the SQL API
function testConnection() {
  const options = {
    hostname: '53638dc6c7b9ca1c643df5233680c327.sql.my',
    port: 443,
    path: '/ACCOUNTAPI',
    method: 'GET',
    rejectUnauthorized: false,
    timeout: 10000
  };

  console.log('Testing basic connection to SQL API...');
  console.log('Hostname:', options.hostname);
  console.log('Path:', options.path);

  const req = https.request(options, (res) => {
    console.log(`Status: ${res.statusCode}`);
    console.log('Headers:', res.headers);

    let data = '';
    res.on('data', (chunk) => {
      data += chunk;
    });

    res.on('end', () => {
      console.log('Response body:', data);
    });
  });

  req.on('error', (e) => {
    console.error(`Problem with request: ${e.message}`);
  });

  req.on('timeout', () => {
    console.error('Request timed out');
    req.destroy();
  });

  req.end();
}

// Test with different paths
function testPaths() {
  const paths = [
    '/ACCOUNTAPI',
    '/ACCOUNTAPI/api',
    '/ACCOUNTAPI/api/Company/GetInfo',
    '/ACCOUNTAPI/api/Account/GetBankAccount'
  ];

  paths.forEach(path => {
    console.log(`\nTesting path: ${path}`);

    const options = {
      hostname: '53638dc6c7b9ca1c643df5233680c327.sql.my',
      port: 443,
      path: path,
      method: 'GET',
      rejectUnauthorized: false,
      timeout: 5000
    };

    const req = https.request(options, (res) => {
      console.log(`Status: ${res.statusCode}`);
      console.log('Headers:', Object.keys(res.headers));
    });

    req.on('error', (e) => {
      console.error(`Error: ${e.message}`);
    });

    req.on('timeout', () => {
      console.error('Request timed out');
      req.destroy();
    });

    req.end();
  });
}

// Test with curl-like request
function testWithCurl() {
  console.log('\nTesting with curl-like request...');

  const axios = require('axios');

  const config = {
    method: 'get',
    url: 'https://53638dc6c7b9ca1c643df5233680c327.sql.my/ACCOUNTAPI',
    timeout: 10000,
    httpsAgent: new https.Agent({
      rejectUnauthorized: false
    })
  };

  axios(config)
    .then(response => {
      console.log('Response status:', response.status);
      console.log('Response headers:', response.headers);
      console.log('Response data:', response.data);
    })
    .catch(error => {
      console.error('Error:', error.message);
      if (error.response) {
        console.log('Response status:', error.response.status);
        console.log('Response data:', error.response.data);
      }
    });
}

// Run tests
console.log('=== SQL API Connection Test ===');
testConnection();

setTimeout(() => {
  testPaths();
}, 2000);

setTimeout(() => {
  testWithCurl();
}, 4000);
