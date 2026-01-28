import axios from 'axios';
import crypto from 'crypto';
import dotenv from 'dotenv';

dotenv.config();

const ACCESS_KEY = '53638dc6c7b9ca1c643df5233680c327.sql.my/ACCOUNTAPI';
const SECRET_KEY = process.env.API_SECRET_KEY;
const HOST = 'api.sql.my';
const REGION = 'ap-southeast-5';
const SERVICE = 'sqlaccount';

function sign(key, msg) {
  return crypto.createHmac('sha256', key).update(msg).digest();
}

async function testEndpoint(path, query = '') {
  const method = 'GET';
  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\\d{3}/g, '');
  const dateStamp = amzDate.substring(0, 8);

  // Step 1: Create canonical request
  const canonicalUri = path;

  // AWS requires sorted and URL-encoded query string
  let canonicalQuerystring = '';
  if (query) {
    const params = query.split('&');
    const kvPairs = params.map(p => p.split('='));
    const sorted = kvPairs.sort(([a], [b]) => a.localeCompare(b));
    canonicalQuerystring = sorted
      .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v || '')}`)
      .join('&');
  }
  const payloadHash = crypto.createHash('sha256').update('').digest('hex');
  const canonicalHeaders = `host:${HOST}
x-amz-date:${amzDate}
`;
  const signedHeaders = 'host;x-amz-date';

  const canonicalRequest = [
    method,
    canonicalUri,
    canonicalQuerystring,
    canonicalHeaders,
    signedHeaders,
    payloadHash
  ].join('\n');

  // Step 2: Create string to sign
  const algorithm = 'AWS4-HMAC-SHA256';
  const credentialScope = `${dateStamp}/${REGION}/${SERVICE}/aws4_request`;
  const hashedCanonicalRequest = crypto.createHash('sha256').update(canonicalRequest).digest('hex');

  const stringToSign = [
    algorithm,
    amzDate,
    credentialScope,
    hashedCanonicalRequest
  ].join('\n');

  // Step 3: Calculate signature
  const kDate = sign('AWS4' + SECRET_KEY, dateStamp);
  const kRegion = sign(kDate, REGION);
  const kService = sign(kRegion, SERVICE);
  const kSigning = sign(kService, 'aws4_request');
  const signature = crypto.createHmac('sha256', kSigning).update(stringToSign).digest('hex');

  // Step 4: Create authorization header
  const authorizationHeader = `${algorithm} Credential=${ACCESS_KEY}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;

  const headers = {
    'Host': HOST,
    'x-amz-date': amzDate,
    'Authorization': authorizationHeader
  };

  try {
    const response = await axios.get(`https://${HOST}${path}${query ? '?' + query : ''}`, {
      headers,
      timeout: 10000,
      responseType: 'text'
    });

    const isJson = response.data.startsWith('{') || response.data.startsWith('[');

    return {
      path,
      status: response.status,
      success: isJson && response.status === 200,
      dataPreview: isJson ? response.data.substring(0, 200) : response.data.substring(0, 200)
    };

  } catch (error) {
    return {
      path,
      status: error.response?.status || 'ERROR',
      success: false,
      error: error.message
    };
  }
}

async function runComprehensiveTest() {
  console.log('=== COMPREHENSIVE AWS V4 SIGNATURE TEST ===\\n');
  console.log('Testing against: https://api.sql.my');
  console.log('Access Key:', ACCESS_KEY);
  console.log('Region:', REGION);
  console.log('Service:', SERVICE);
  console.log('');

  const endpoints = [
    { path: '/area', query: '' },
    { path: '/agent', query: 'offset=0&limit=5' },
    { path: '/customer', query: 'offset=0&limit=5' },
    { path: '/salesinvoice', query: 'offset=0&limit=5' },
    { path: '/stockitem', query: 'offset=0&limit=5' },
  ];

  let passCount = 0;
  let failCount = 0;

  for (const endpoint of endpoints) {
    console.log(`Testing ${endpoint.path}...`);
    const result = await testEndpoint(endpoint.path, endpoint.query);

    if (result.success) {
      console.log(`  ✅ PASS - Status: ${result.status}`);
      console.log(`  Data: ${result.dataPreview}...`);
      passCount++;
    } else {
      console.log(`  ❌ FAIL - Status: ${result.status}`);
      if (result.error) console.log(`  Error: ${result.error}`);
      failCount++;
    }
    console.log('');

    await new Promise(resolve => setTimeout(resolve, 500));
  }

  console.log('=== TEST SUMMARY ===');
  console.log(`Passed: ${passCount}/${endpoints.length}`);
  console.log(`Failed: ${failCount}/${endpoints.length}`);
  console.log('');

  if (passCount === endpoints.length) {
    console.log('🎉 ALL TESTS PASSED!');
    console.log('AWS Signature V4 authentication is working correctly.');
    console.log('API is accessible and returning data.');
    process.exit(0);
  } else {
    console.log('❌ SOME TESTS FAILED');
    console.log('Check the error messages above.');
    process.exit(1);
  }
}

runComprehensiveTest();
