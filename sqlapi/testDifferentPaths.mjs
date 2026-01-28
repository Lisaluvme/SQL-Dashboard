import axios from 'axios';
import crypto from 'crypto';
import dotenv from 'dotenv';

dotenv.config();

const ACCESS_KEY_RAW = process.env.API_ACCESS_KEY;
const SECRET_KEY = process.env.API_SECRET_KEY;
const ACCESS_KEY = ACCESS_KEY_RAW.split('.')[0];
const HOST = ACCESS_KEY_RAW.split('/')[0];

console.log('=== Testing Different Path Variations ===\n');

function sign(key, msg) {
  return crypto.createHmac('sha256', key).update(msg).digest();
}

async function testPath(path, description) {
  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '');
  const dateStamp = amzDate.substring(0, 8);

  const method = 'GET';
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
    'Authorization': authorizationHeader,
    'Accept': 'application/json'
  };

  console.log(`Testing: ${description}`);
  console.log(`Path: ${path}`);

  try {
    const response = await axios.get(`https://${HOST}${path}?${query}`, {
      headers,
      timeout: 10000
    });

    const isJson = typeof response.data === 'object' && !response.data.error;
    const isHtml = typeof response.data === 'string' && response.data.includes('<!DOCTYPE');

    if (isJson) {
      console.log(`✅ Status: ${response.status} - Got JSON data!`);
      if (Array.isArray(response.data)) {
        console.log(`   Array with ${response.data.length} items`);
      } else if (response.data.data) {
        console.log(`   Object with ${response.data.data.length || '?'} items`);
      }
      console.log(`   Sample:`, JSON.stringify(response.data).substring(0, 200));
    } else if (isHtml) {
      console.log(`⚠️  Status: ${response.status} - Got HTML (web interface)`);
    } else {
      console.log(`❓ Status: ${response.status} - Unknown response type`);
    }

    return isJson;
  } catch (error) {
    console.log(`❌ Status: ${error.response?.status || 'ERR'}`);
    return false;
  }
}

async function runTests() {
  const paths = [
    { path: '/salesinvoice', desc: 'Basic /salesinvoice' },
    { path: '/SalesInvoice', desc: 'Capitalized /SalesInvoice' },
    { path: '/api/salesinvoice', desc: '/api/salesinvoice' },
    { path: '/API/salesinvoice', desc: '/API/salesinvoice' },
    { path: '/v1/salesinvoice', desc: '/v1/salesinvoice' },
    { path: '/v1.0/salesinvoice', desc: '/v1.0/salesinvoice' },
    { path: '/rest/salesinvoice', desc: '/rest/salesinvoice' },
    { path: '/restapi/salesinvoice', desc: '/restapi/salesinvoice' },
    { path: '/ACCOUNTAPI/api/salesinvoice', desc: '/ACCOUNTAPI/api/salesinvoice' },
    { path: '/ACCOUNTAPI/v1/salesinvoice', desc: '/ACCOUNTAPI/v1/salesinvoice' },
  ];

  console.log('========================================\n');

  for (const test of paths) {
    const success = await testPath(test.path, test.desc);
    if (success) {
      console.log(`\n🎉 FOUND WORKING ENDPOINT: ${test.path}`);
      break;
    }
    await new Promise(resolve => setTimeout(resolve, 500));
  }

  console.log('\n========================================');
  console.log('Tests completed');
  console.log('========================================\n');

  process.exit(0);
}

runTests();
