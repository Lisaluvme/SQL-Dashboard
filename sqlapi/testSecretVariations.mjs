import axios from 'axios';
import crypto from 'crypto';
import dotenv from 'dotenv';

dotenv.config();

const ACCESS_KEY_RAW = process.env.API_ACCESS_KEY;
const SECRET_KEY = process.env.API_SECRET_KEY;
const HOST = ACCESS_KEY_RAW.split('/')[0];

console.log('=== Testing Secret Key Variations ===\n');

function sign(key, msg) {
  return crypto.createHmac('sha256', key).update(msg).digest();
}

async function testWithSecret(secret, desc) {
  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '');
  const dateStamp = amzDate.substring(0, 8);

  const accessKey = ACCESS_KEY_RAW.split('.')[0];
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

  const kDate = sign('AWS4' + secret, dateStamp);
  const kRegion = sign(kDate, region);
  const kService = sign(kRegion, service);
  const kSigning = sign(kService, 'aws4_request');
  const signature = crypto.createHmac('sha256', kSigning).update(stringToSign).digest('hex');

  const authorizationHeader = `${algorithm} Credential=${accessKey}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;

  const headers = {
    'x-amz-date': amzDate,
    'Authorization': authorizationHeader
  };

  console.log(`Testing: ${desc}`);
  console.log(`Secret used: ${secret.substring(0, 20)}...`);

  try {
    const response = await axios.get(`https://${HOST}${path}?${query}`, { headers, timeout: 10000 });
    const isJson = typeof response.data === 'object';

    if (isJson) {
      console.log(`✅ Status: ${response.status} - Got JSON data!`);
      console.log(`Sample:`, JSON.stringify(response.data).substring(0, 200));
      return true;
    } else {
      console.log(`⚠️  Status: ${response.status} - Got HTML`);
    }
  } catch (error) {
    console.log(`❌ Status: ${error.response?.status}`);
  }

  console.log();
  return false;
}

async function runTests() {
  console.log('========================================\n');

  // Test different secret key variations
  await testWithSecret(SECRET_KEY, 'Original secret key');
  await testWithSecret(SECRET_KEY.toLowerCase(), 'Lowercase secret');
  await testWithSecret(SECRET_KEY.toUpperCase(), 'Uppercase secret');
  await testWithSecret(SECRET_KEY.trim(), 'Trimmed secret');
  await testWithSecret('AWS4' + SECRET_KEY, 'AWS4 prefix');

  console.log('========================================\n');
  process.exit(0);
}

runTests();
