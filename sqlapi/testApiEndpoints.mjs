import dotenv from 'dotenv';
import crypto from 'crypto';
import https from 'https';

dotenv.config();

const accessKeyRaw = process.env.API_ACCESS_KEY;
const secretKey = process.env.API_SECRET_KEY;

// Extract access key and host from the access key string
// Format: 53638dc6c7b9ca1c643df5233680c327.sql.my/ACCOUNTAPI
// The FULL host is: 53638dc6c7b9ca1c643df5233680c327.sql.my
const firstDotIndex = accessKeyRaw.indexOf('.');
const accessKey = accessKeyRaw.substring(0, firstDotIndex);
const rest = accessKeyRaw.substring(firstDotIndex + 1);
const slashIndex = rest.indexOf('/');
const host = rest.substring(0, slashIndex);  // This gives: sql.my - WRONG!
// Actually, we need to include the access key prefix in the host
const fullHost = `${accessKey}.${host}`;  // This gives: 53638dc6c7b9ca1c643df5233680c327.sql.my

console.log('Testing SQL API Endpoints');
console.log('Access Key:', accessKey);
console.log('Host:', fullHost);
console.log('Service: execute-api');
console.log('Region: ap-southeast-1');

function sign(key, msg) {
  return crypto.createHmac('sha256', key).update(msg).digest();
}

function signRequest(method, path, body = '') {
  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '');
  const dateStamp = amzDate.substring(0, 8);

  const canonicalUri = path;
  const canonicalQuerystring = '';
  const canonicalHeaders = `host:${fullHost}\nx-amz-date:${amzDate}\n`;
  const signedHeaders = 'host;x-amz-date';
  const payloadHash = crypto.createHash('sha256').update(body).digest('hex');

  const canonicalRequest = [
    method,
    canonicalUri,
    canonicalQuerystring,
    canonicalHeaders,
    signedHeaders,
    payloadHash,
  ].join('\n');

  const algorithm = 'AWS4-HMAC-SHA256';
  const credentialScope = `${dateStamp}/ap-southeast-1/execute-api/aws4_request`;
  const stringToSign = [
    algorithm,
    amzDate,
    credentialScope,
    crypto.createHash('sha256').update(canonicalRequest).digest('hex'),
  ].join('\n');

  const kDate = sign('AWS4' + secretKey, dateStamp);
  const kRegion = sign(kDate, 'ap-southeast-1');
  const kService = sign(kRegion, 'execute-api');
  const kSigning = sign(kService, 'aws4_request');
  const signature = crypto.createHmac('sha256', kSigning).update(stringToSign).digest('hex');

  const authorizationHeader = `${algorithm} Credential=${accessKey}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;

  return {
    'x-amz-date': amzDate,
    'Authorization': authorizationHeader,
  };
}

// Test different endpoint paths
const endpoints = [
  '/ACCOUNTAPI',
  '/ACCOUNTAPI/',
  '/ACCOUNTAPI/version',
  '/ACCOUNTAPI/salesinvoice',
  '/ACCOUNTAPI/salesinvoice?offset=0&limit=10',
  '/ACCOUNTAPI/api/salesinvoice',
  '/ACCOUNTAPI/api/salesinvoice?offset=0&limit=10',
];

async function testEndpoint(path) {
  return new Promise((resolve) => {
    console.log(`\n========================================`);
    console.log(`Testing: ${path}`);
    console.log(`========================================`);

    const headers = signRequest('GET', path);

    const options = {
      hostname: fullHost,
      port: 443,
      path: path,
      method: 'GET',
      headers: headers,
      timeout: 10000
    };

    const req = https.request(options, (res) => {
      console.log(`Status: ${res.statusCode}`);
      console.log('Headers:', JSON.stringify(res.headers, null, 2));

      let data = '';
      res.on('data', (chunk) => {
        data += chunk;
      });

      res.on('end', () => {
        console.log('Response (first 500 chars):');
        console.log(data.substring(0, 500));
        resolve();
      });
    });

    req.on('error', (e) => {
      console.error(`Error: ${e.message}`);
      resolve();
    });

    req.on('timeout', () => {
      console.error('Request timed out');
      req.destroy();
      resolve();
    });

    req.end();
  });
}

async function runTests() {
  for (const endpoint of endpoints) {
    await testEndpoint(endpoint);
    await new Promise(resolve => setTimeout(resolve, 1000));
  }
}

runTests().then(() => {
  console.log('\n========================================');
  console.log('All tests completed');
  console.log('========================================');
});
