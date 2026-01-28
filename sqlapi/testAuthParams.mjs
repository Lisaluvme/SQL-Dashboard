import dotenv from 'dotenv';
import crypto from 'crypto';
import https from 'https';

dotenv.config();

const accessKeyRaw = process.env.API_ACCESS_KEY;
const secretKey = process.env.API_SECRET_KEY;

const firstDotIndex = accessKeyRaw.indexOf('.');
const accessKey = accessKeyRaw.substring(0, firstDotIndex);
const rest = accessKeyRaw.substring(firstDotIndex + 1);
const slashIndex = rest.indexOf('/');
const host = rest.substring(0, slashIndex);
const fullHost = `${accessKey}.${host}`;

console.log('Testing different authentication parameter combinations');
console.log('Access Key:', accessKey);
console.log('Host:', fullHost);

function sign(key, msg) {
  return crypto.createHmac('sha256', key).update(msg).digest();
}

function signRequest(method, path, service, region, body = '') {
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

  const authorizationHeader = `${algorithm} Credential=${accessKey}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;

  return {
    'x-amz-date': amzDate,
    'Authorization': authorizationHeader,
  };
}

// Test different combinations
const combinations = [
  { service: 'execute-api', region: 'ap-southeast-1', path: '/ACCOUNTAPI/version' },
  { service: 'execute-api', region: 'ap-southeast-5', path: '/ACCOUNTAPI/version' },
  { service: 'sqlaccount', region: 'ap-southeast-1', path: '/ACCOUNTAPI/version' },
  { service: 'sqlaccount', region: 'ap-southeast-5', path: '/ACCOUNTAPI/version' },
  { service: 'sqlapi', region: 'ap-southeast-1', path: '/ACCOUNTAPI/version' },
  { service: 'api', region: 'ap-southeast-1', path: '/ACCOUNTAPI/version' },
];

async function testCombo(service, region, path) {
  return new Promise((resolve) => {
    const headers = signRequest('GET', path, service, region);

    const options = {
      hostname: fullHost,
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
        const success = res.statusCode === 200 && (data.startsWith('{') || data.startsWith('['));
        console.log(`${success ? '✅' : '❌'} Service: ${service.padEnd(15)} Region: ${region.padEnd(18)} Status: ${res.statusCode} ${success ? '- SUCCESS!' : ''}`);
        if (success && data.length < 500) {
          console.log(`   Response: ${data.substring(0, 200)}`);
        }
        resolve({ service, region, status: res.statusCode, success });
      });
    });

    req.on('error', (e) => {
      console.log(`❌ Service: ${service.padEnd(15)} Region: ${region.padEnd(18)} Error: ${e.message}`);
      resolve({ service, region, error: e.message, success: false });
    });

    req.on('timeout', () => {
      req.destroy();
      console.log(`❌ Service: ${service.padEnd(15)} Region: ${region.padEnd(18)} Timeout`);
      resolve({ service, region, error: 'timeout', success: false });
    });

    req.end();
  });
}

async function runTests() {
  console.log('\n========================================');
  console.log('Testing Authentication Combinations');
  console.log('========================================\n');

  for (const combo of combinations) {
    await testCombo(combo.service, combo.region, combo.path);
    await new Promise(resolve => setTimeout(resolve, 500));
  }

  console.log('\n========================================');
  console.log('Tests completed');
  console.log('========================================\n');
}

runTests();
