const http = require('http');

const data = JSON.stringify({
  code: 'INVALID-CODE',
  docdate: '2026-01-23',
  docamt: 500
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

console.log('=== Testing with INVALID Customer Code ===');
console.log('Payload:', data);
console.log('');

const req = http.request(options, (res) => {
  console.log(`Status Code: ${res.statusCode}`);

  let body = '';
  res.on('data', (chunk) => { body += chunk; });
  res.on('end', () => {
    console.log('Response:');
    try {
      const json = JSON.parse(body);
      console.log(JSON.stringify(json, null, 2));
    } catch (e) {
      console.log(body);
    }
  });
});

req.on('error', (error) => { console.error('Error:', error.message); });
req.write(data);
req.end();
