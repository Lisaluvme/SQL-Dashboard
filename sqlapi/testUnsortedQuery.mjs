import axios from 'axios';
import crypto from 'crypto';
import dotenv from 'dotenv';

dotenv.config();

const ACCESS_KEY_RAW = process.env.API_ACCESS_KEY;
const SECRET_KEY = process.env.API_SECRET_KEY;
const ACCESS_KEY = ACCESS_KEY_RAW.split('.')[0];
const HOST = ACCESS_KEY_RAW.split('/')[0];

console.log('=== Testing Unsorted Query Parameters ===\n');

function sign(key, msg) {
  return crypto.createHmac('sha256', key).update(msg).digest();
}

async function testUnsorted() {
  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '');
  const dateStamp = amzDate.substring(0, 8);

  const method = 'GET';
  const path = '/salesinvoice';
  const query = 'offset=0&limit=10';  // DON'T sort
  const region = 'ap-southeast-5';
  const service = 'sqlaccount';
  const body = '';

  // Use query as-is (unsorted)
  const canonicalQuerystring = query;

  const payloadHash = crypto.createHash('sha256').update(body).digest('hex');
  const canonicalHeaders = `host:${HOST}\nx-amz-date:${amzDate}\n`;
  const signedHeaders = 'host;x-amz-date';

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
  const kService = sign(kRegion, service);
  const kSigning = sign(kService, 'aws4_request');
  const signature = crypto.createHmac('sha256', kSigning).update(stringToSign).digest('hex');

  const authorizationHeader = `${algorithm} Credential=${ACCESS_KEY}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;

  console.log(`Testing with unsorted query: ${query}`);
  console.log(`Authorization: ${authorizationHeader.substring(0, 100)}...`);

  const headers = {
    'x-amz-date': amzDate,
    'Authorization': authorizationHeader,
    'Content-Type': 'application/json'
  };

  try {
    const response = await axios.get(`https://${HOST}${path}?${query}`, { headers });
    console.log(`✅ Status: ${response.status}`);
    if (typeof response.data === 'object') {
      console.log(`Got JSON data! Sample:`, JSON.stringify(response.data).substring(0, 300));
    }
    return true;
  } catch (error) {
    console.log(`❌ Status: ${error.response?.status}`);
    return false;
  }
}

async function testNoContentType() {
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
  const kService = sign(kRegion, service);
  const kSigning = sign(kService, 'aws4_request');
  const signature = crypto.createHmac('sha256', kSigning).update(stringToSign).digest('hex');

  const authorizationHeader = `${algorithm} Credential=${ACCESS_KEY}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;

  console.log(`\nTesting without Content-Type header`);

  const headers = {
    'x-amz-date': amzDate,
    'Authorization': authorizationHeader
  };

  try {
    const response = await axios.get(`https://${HOST}${path}?${query}`, { headers });
    console.log(`✅ Status: ${response.status}`);
    if (typeof response.data === 'object') {
      console.log(`Got JSON data! Sample:`, JSON.stringify(response.data).substring(0, 300));
    }
    return true;
  } catch (error) {
    console.log(`❌ Status: ${error.response?.status}`);
    return false;
  }
}

async function testWithSlash() {
  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '');
  const dateStamp = amzDate.substring(0, 8);

  const method = 'GET';
  const path = '/ACCOUNTAPI/salesinvoice';  // Try with ACCOUNTAPI prefix
  const query = 'offset=0&limit=10';
  const region = 'ap-southeast-5';
  const service = 'sqlaccount';
  const body = '';

  const canonicalQuerystring = query.split('&').sort().join('&');
  const payloadHash = crypto.createHash('sha256').update(body).digest('hex');
  const canonicalHeaders = `host:${HOST}\nx-amz-date:${amzDate}\n`;
  const signedHeaders = 'host;x-amz-date';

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
  const kService = sign(kRegion, service);
  const kSigning = sign(kService, 'aws4_request');
  const signature = crypto.createHmac('sha256', kSigning).update(stringToSign).digest('hex');

  const authorizationHeader = `${algorithm} Credential=${ACCESS_KEY}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;

  console.log(`\nTesting with /ACCOUNTAPI prefix in path`);

  const headers = {
    'x-amz-date': amzDate,
    'Authorization': authorizationHeader
  };

  try {
    const response = await axios.get(`https://${HOST}${path}?${query}`, { headers });
    console.log(`✅ Status: ${response.status}`);
    if (typeof response.data === 'string' && response.data.includes('<!DOCTYPE')) {
      console.log(`Got HTML (web interface)`);
    } else if (typeof response.data === 'object') {
      console.log(`Got JSON data! Sample:`, JSON.stringify(response.data).substring(0, 300));
    }
    return true;
  } catch (error) {
    console.log(`❌ Status: ${error.response?.status}`);
    return false;
  }
}

async function runTests() {
  await testUnsorted();
  await testNoContentType();
  await testWithSlash();

  console.log('\n========================================');
  console.log('Tests completed');
  console.log('========================================\n');

  process.exit(0);
}

runTests();
