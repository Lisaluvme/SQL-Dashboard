import dotenv from 'dotenv';
import crypto from 'crypto';
import https from 'https';

dotenv.config();

const accessKey = process.env.API_ACCESS_KEY;
const secretKey = process.env.API_SECRET_KEY;

// Extract the access key part only (before the first dot)
const accessKeyId = accessKey.split('.')[0];

console.log('Testing API Gateway Endpoint');
console.log('Access Key ID:', accessKeyId);
console.log('Access Key:', accessKey);

function sign(key, msg) {
  return crypto.createHmac('sha256', key).update(msg).digest();
}

function signRequest(method, host, path, region, service, body = '') {
  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '');
  const dateStamp = amzDate.substring(0, 8);

  const canonicalUri = path;
  const canonicalQuerystring = '';
  const canonicalHeaders = `host:${host}\nx-amz-date:${amzDate}\n`;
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
  const credentialScope = `${dateStamp}/${region}/${service}/aws4_request`;
  const stringToSign = [
    algorithm,
    amzDate,
    credentialScope,
    crypto.createHash('sha256').update(canonicalRequest).digest('hex'),
  ].join('\n');

  const kDate = sign('AWS4' + secretKey, dateStamp);
  const kRegion = sign(kDate, region);
  const kServiceVal = sign(kRegion, service);
  const kSigning = sign(kServiceVal, 'aws4_request');
  const signature = crypto.createHmac('sha256', kSigning).update(stringToSign).digest('hex');

  const authorizationHeader = `${algorithm} Credential=${accessKeyId}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;

  return {
    'x-amz-date': amzDate,
    'Authorization': authorizationHeader,
  };
}

// Test different API Gateway endpoints
const tests = [
  { host: 'api.sql.my', path: '/salesinvoice', region: 'ap-southeast-1', service: 'execute-api' },
  { host: 'api.sql.my', path: '/salesinvoice?offset=0&limit=10', region: 'ap-southeast-1', service: 'execute-api' },
  { host: 'api.sql.my', path: '/prod/salesinvoice', region: 'ap-southeast-1', service: 'execute-api' },
  { host: 'api.sql.my', path: '/ACCOUNTAPI/salesinvoice', region: 'ap-southeast-1', service: 'execute-api' },
];

async function testEndpoint(host, path, region, service) {
  return new Promise((resolve) => {
    console.log(`\n--- Testing: ${host}${path} ---`);
    console.log(`Region: ${region}, Service: ${service}`);

    // Handle query string for signing
    const signPath = path.split('?')[0];
    const headers = signRequest('GET', host, signPath, region, service);

    const options = {
      hostname: host,
      port: 443,
      path: path,
      method: 'GET',
      headers: headers,
      timeout: 10000
    };

    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => {
        const isJson = data.startsWith('{') || data.startsWith('[');
        const isSuccess = res.statusCode === 200 && isJson;

        console.log(`Status: ${res.statusCode}`);
        console.log(`Content-Type: ${res.headers['content-type']}`);
        if (isSuccess) {
          console.log('✅ SUCCESS - Got JSON response!');
          console.log(`Data (first 500 chars): ${data.substring(0, 500)}`);
        } else if (res.statusCode !== 200) {
          console.log(`Response (first 300 chars): ${data.substring(0, 300)}`);
        } else {
          console.log(`Got HTML - not the API endpoint`);
        }
        resolve({ host, path, status: res.statusCode, success: isSuccess });
      });
    });

    req.on('error', (e) => {
      console.log(`❌ Error: ${e.message}`);
      resolve({ host, path, error: e.message, success: false });
    });

    req.on('timeout', () => {
      req.destroy();
      console.log('❌ Timeout');
      resolve({ host, path, error: 'timeout', success: false });
    });

    req.end();
  });
}

async function runTests() {
  console.log('\n========================================');
  console.log('Testing API Gateway Endpoints');
  console.log('========================================\n');

  for (const test of tests) {
    await testEndpoint(test.host, test.path, test.region, test.service);
    await new Promise(resolve => setTimeout(resolve, 1000));
  }

  console.log('\n========================================');
  console.log('Tests completed');
  console.log('========================================\n');
}

runTests();
