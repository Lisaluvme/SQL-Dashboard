import axios from 'axios';
import crypto from 'crypto';
import dotenv from 'dotenv';

dotenv.config();

// Use the FULL access key as provided
const ACCESS_KEY = process.env.API_ACCESS_KEY;  // Full: 53638dc6c7b9ca1c643df5233680c327.sql.my/ACCOUNTAPI
const SECRET_KEY = process.env.API_SECRET_KEY;
const HOST = process.env.API_ACCESS_KEY.split('/')[0];

console.log('=== Testing with Full Access Key ===\n');
console.log(`Access Key: ${ACCESS_KEY}`);
console.log(`Host: ${HOST}\n`);

function sign(key, msg) {
  return crypto.createHmac('sha256', key).update(msg).digest();
}

async function test1() {
  console.log('--- Test 1: Full access key with ap-southeast-5/sqlaccount ---');

  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '');
  const dateStamp = amzDate.substring(0, 8);

  const method = 'GET';
  const path = '/salesinvoice';
  const query = 'offset=0&limit=10';
  const region = 'ap-southeast-5';
  const service = 'sqlaccount';
  const body = '';

  const canonicalQuerystring = query.split('&').sort().join('&');
  const payloadHash = crypto.createHash('sha256').update(body).digest('hex');
  const canonicalHeaders = `host:${HOST}\nx-amz-date:${amzDate}\n`;
  const signedHeaders = 'host;x-amz-date';

  const canonicalRequest = [method, path, canonicalQuerystring, canonicalHeaders, signedHeaders, payloadHash].join('\n');
  const algorithm = 'AWS4-HMAC-SHA256';
  const credentialScope = `${dateStamp}/${region}/${service}/aws4_request`;
  const stringToSign = [algorithm, amzDate, credentialScope, crypto.createHash('sha256').update(canonicalRequest).digest('hex')].join('\n');

  const kDate = sign('AWS4' + SECRET_KEY, dateStamp);
  const kRegion = sign(kDate, region);
  const kService = sign(kRegion, service);
  const kSigning = sign(kService, 'aws4_request');
  const signature = crypto.createHmac('sha256', kSigning).update(stringToSign).digest('hex');

  const authorizationHeader = `${algorithm} Credential=${ACCESS_KEY}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;

  const headers = {
    'x-amz-date': amzDate,
    'Authorization': authorizationHeader
  };

  try {
    const response = await axios.get(`https://${HOST}${path}?${query}`, { headers, timeout: 10000 });
    console.log(`✅ Status: ${response.status}`);
    if (typeof response.data === 'object') {
      console.log(`Got JSON! Sample:`, JSON.stringify(response.data).substring(0, 200));
      return true;
    }
  } catch (error) {
    console.log(`❌ Status: ${error.response?.status}`);
  }
  return false;
}

async function test2() {
  console.log('\n--- Test 2: Full access key with ap-southeast-1/execute-api ---');

  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '');
  const dateStamp = amzDate.substring(0, 8);

  const method = 'GET';
  const path = '/salesinvoice';
  const query = 'offset=0&limit=10';
  const region = 'ap-southeast-1';
  const service = 'execute-api';
  const body = '';

  const canonicalQuerystring = query.split('&').sort().join('&');
  const payloadHash = crypto.createHash('sha256').update(body).digest('hex');
  const canonicalHeaders = `host:${HOST}\nx-amz-date:${amzDate}\n`;
  const signedHeaders = 'host;x-amz-date';

  const canonicalRequest = [method, path, canonicalQuerystring, canonicalHeaders, signedHeaders, payloadHash].join('\n');
  const algorithm = 'AWS4-HMAC-SHA256';
  const credentialScope = `${dateStamp}/${region}/${service}/aws4_request`;
  const stringToSign = [algorithm, amzDate, credentialScope, crypto.createHash('sha256').update(canonicalRequest).digest('hex')].join('\n');

  const kDate = sign('AWS4' + SECRET_KEY, dateStamp);
  const kRegion = sign(kDate, region);
  const kService = sign(kRegion, service);
  const kSigning = sign(kService, 'aws4_request');
  const signature = crypto.createHmac('sha256', kSigning).update(stringToSign).digest('hex');

  const authorizationHeader = `${algorithm} Credential=${ACCESS_KEY}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;

  const headers = {
    'x-amz-date': amzDate,
    'Authorization': authorizationHeader
  };

  try {
    const response = await axios.get(`https://${HOST}${path}?${query}`, { headers, timeout: 10000 });
    console.log(`✅ Status: ${response.status}`);
    if (typeof response.data === 'object') {
      console.log(`Got JSON! Sample:`, JSON.stringify(response.data).substring(0, 200));
      return true;
    }
  } catch (error) {
    console.log(`❌ Status: ${error.response?.status}`);
  }
  return false;
}

async function test3() {
  console.log('\n--- Test 3: Access key without /ACCOUNTAPI suffix ---');

  const accessKeyWithoutSuffix = ACCESS_KEY.split('/')[0];  // 53638dc6c7b9ca1c643df5233680c327.sql.my

  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '');
  const dateStamp = amzDate.substring(0, 8);

  const method = 'GET';
  const path = '/salesinvoice';
  const query = 'offset=0&limit=10';
  const region = 'ap-southeast-5';
  const service = 'sqlaccount';
  const body = '';

  const canonicalQuerystring = query.split('&').sort().join('&');
  const payloadHash = crypto.createHash('sha256').update(body).digest('hex');
  const canonicalHeaders = `host:${HOST}\nx-amz-date:${amzDate}\n`;
  const signedHeaders = 'host;x-amz-date';

  const canonicalRequest = [method, path, canonicalQuerystring, canonicalHeaders, signedHeaders, payloadHash].join('\n');
  const algorithm = 'AWS4-HMAC-SHA256';
  const credentialScope = `${dateStamp}/${region}/${service}/aws4_request`;
  const stringToSign = [algorithm, amzDate, credentialScope, crypto.createHash('sha256').update(canonicalRequest).digest('hex')].join('\n');

  const kDate = sign('AWS4' + SECRET_KEY, dateStamp);
  const kRegion = sign(kDate, region);
  const kService = sign(kRegion, service);
  const kSigning = sign(kService, 'aws4_request');
  const signature = crypto.createHmac('sha256', kSigning).update(stringToSign).digest('hex');

  const authorizationHeader = `${algorithm} Credential=${accessKeyWithoutSuffix}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;

  const headers = {
    'x-amz-date': amzDate,
    'Authorization': authorizationHeader
  };

  try {
    const response = await axios.get(`https://${HOST}${path}?${query}`, { headers, timeout: 10000 });
    console.log(`✅ Status: ${response.status}`);
    if (typeof response.data === 'object') {
      console.log(`Got JSON! Sample:`, JSON.stringify(response.data).substring(0, 200));
      return true;
    }
  } catch (error) {
    console.log(`❌ Status: ${error.response?.status}`);
  }
  return false;
}

async function runTests() {
  const success1 = await test1();
  if (success1) {
    console.log('\n🎉 Test 1 succeeded!');
    process.exit(0);
  }

  const success2 = await test2();
  if (success2) {
    console.log('\n🎉 Test 2 succeeded!');
    process.exit(0);
  }

  const success3 = await test3();
  if (success3) {
    console.log('\n🎉 Test 3 succeeded!');
    process.exit(0);
  }

  console.log('\n❌ All tests failed');
  process.exit(1);
}

runTests();
