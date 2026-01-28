// Test that exactly simulates browser behavior
const http = require('http');

const data = JSON.stringify({
  code: '300-C0001',
  docdate: '2026-01-23',
  docamt: 500,
  description: 'Browser simulation test'
});

const options = {
  hostname: 'localhost',
  port: 3000,
  path: '/api/quotations',
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Content-Length': data.length
  }
};

console.log('=== Testing Browser Simulation ===');
console.log('Sending POST request to http://localhost:3000/api/quotations');
console.log('Payload:', data);
console.log('');

const req = http.request(options, (res) => {
  console.log(`Status Code: ${res.statusCode}`);
  console.log(`Status Message: ${res.statusMessage}`);
  console.log('Headers:', JSON.stringify(res.headers, null, 2));
  console.log('');

  let body = '';
  res.on('data', (chunk) => {
    body += chunk;
  });

  res.on('end', () => {
    console.log('Response Body:');
    try {
      const json = JSON.parse(body);
      console.log(JSON.stringify(json, null, 2));
      if (res.statusCode === 200) {
        console.log('\n✅ SUCCESS - Quotation created');
      } else {
        console.log('\n❌ FAILED - Status code:', res.statusCode);
      }
    } catch (e) {
      console.log(body);
    }
  });
});

req.on('error', (error) => {
  console.error('Error:', error.message);
});

req.write(data);
req.end();
