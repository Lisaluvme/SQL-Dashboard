import axios from 'axios';
import crypto from 'crypto';
import dotenv from 'dotenv';

dotenv.config();

const ACCESS_KEY_RAW = process.env.API_ACCESS_KEY;
const SECRET_KEY = process.env.API_SECRET_KEY;
const ACCESS_KEY = ACCESS_KEY_RAW.split('.')[0];
const HOST = ACCESS_KEY_RAW.split('/')[0];

console.log('=== Testing AWS SigV4 Parameter Combinations ===\n');

function sign(key, msg) {
  return crypto.createHmac('sha256', key).update(msg).digest();
}

async function testSigV4(service, region, path) {
  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '');
  const dateStamp = amzDate.substring(0, 8);

  const method = 'GET';
  const query = 'offset=0&limit=10';
  const canonicalQuerystring = query.split('&').sort().join('&');
  const canonicalHeaders = `host:${HOST}\nx-amz-date:${amzDate}\n`;
  const signedHeaders = 'host;x-amz-date';
  const payloadHash = crypto.createHash('sha256').update('').digest('hex');

  const canonicalRequest = [
    method,
    path,
    canonicalQuerystring,
    canonicalHeaders,
    signedHeaders,
    payloadHash
  ].join('\n');

  const algorithm = 'AWS4-HMAC-SHA256';
  const credentialScope = `${dateStamp}/${region}/${service}/aws4_request`;
  const stringToSign = [
    algorithm,
    amzDate,
    credentialScope,
    crypto.createHash('sha256').update(canonicalRequest).digest('hex')
  ].join('\n');

  const kDate = sign('AWS4' + SECRET_KEY, dateStamp);
  const kRegion = sign(kDate, region);
  const kServiceVal = sign(kRegion, service);
  const kSigning = sign(kServiceVal, 'aws4_request');
  const signature = crypto.createHmac('sha256', kSigning).update(stringToSign).digest('hex');

  const authorizationHeader = `${algorithm} Credential=${ACCESS_KEY}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;

  const headers = {
    'x-amz-date': amzDate,
    'Authorization': authorizationHeader,
    'Content-Type': 'application/json'
  };

  try {
    const response = await axios({
      method,
      url: `https://${HOST}${path}?${query}`,
      headers,
      timeout: 10000,
      httpsAgent: false
    });

    const isJson = typeof response.data === 'object';
    const success = response.status === 200 && isJson;

    console.log(`${success ? '✅' : '❌'} Service: ${service.padEnd(20)} Region: ${region.padEnd(20)} Path: ${path.padEnd(20)} Status: ${response.status}${success ? ' - SUCCESS!' : ''}`);

    if (success && Array.isArray(response.data) && response.data.length > 0) {
      console.log(`   Found ${response.data.length} items!`);
      console.log(`   First item: ${JSON.stringify(response.data[0]).substring(0, 200)}...`);
    }

    return { service, region, path, status: response.status, success };

  } catch (error) {
    const status = error.response ? error.response.status : 'ERR';
    const result = status === 401 ? '❌' : (status === 502 ? '⚠️' : '❌');
    console.log(`${result} Service: ${service.padEnd(20)} Region: ${region.padEnd(20)} Path: ${path.padEnd(20)} Status: ${status}`);
    return { service, region, path, status, success: false };
  }
}

async function runTests() {
  const combinations = [
    // Different service names
    { service: 'sqlaccount', region: 'ap-southeast-5', path: '/salesinvoice' },
    { service: 'execute-api', region: 'ap-southeast-5', path: '/salesinvoice' },
    { service: 'api', region: 'ap-southeast-5', path: '/salesinvoice' },

    // Different regions
    { service: 'sqlaccount', region: 'ap-southeast-1', path: '/salesinvoice' },
    { service: 'execute-api', region: 'ap-southeast-1', path: '/salesinvoice' },

    // Different paths
    { service: 'sqlaccount', region: 'ap-southeast-5', path: '/ACCOUNTAPI/salesinvoice' },
    { service: 'sqlaccount', region: 'ap-southeast-5', path: '/api/salesinvoice' },
    { service: 'sqlaccount', region: 'ap-southeast-5', path: '/salesinvoice/' },
  ];

  console.log('Testing combinations...\n');

  for (const combo of combinations) {
    await testSigV4(combo.service, combo.region, combo.path);
    await new Promise(resolve => setTimeout(resolve, 500));
  }

  console.log('\n========================================');
  console.log('Tests completed');
  console.log('========================================\n');

  process.exit(0);
}

runTests();
