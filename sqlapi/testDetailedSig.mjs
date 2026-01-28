import axios from 'axios';
import crypto from 'crypto';
import dotenv from 'dotenv';

dotenv.config();

const ACCESS_KEY_RAW = process.env.API_ACCESS_KEY;
const SECRET_KEY = process.env.API_SECRET_KEY;
const ACCESS_KEY = ACCESS_KEY_RAW.split('.')[0];
const HOST = ACCESS_KEY_RAW.split('/')[0];

console.log('=== Detailed AWS SigV4 Debug ===\n');

function sign(key, msg) {
  return crypto.createHmac('sha256', key).update(msg).digest();
}

async function testWithDebug() {
  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '');
  const dateStamp = amzDate.substring(0, 8);

  const method = 'GET';
  const path = '/salesinvoice';
  const query = 'offset=0&limit=10';
  const region = 'ap-southeast-5';
  const service = 'sqlaccount';
  const body = '';

  // Step 1: Create canonical query string
  const queryParams = query.split('&').sort();
  const canonicalQuerystring = queryParams.join('&');

  // Step 2: Create canonical headers
  const payloadHash = crypto.createHash('sha256').update(body).digest('hex');
  const canonicalHeaders = `host:${HOST}\nx-amz-content-sha256:${payloadHash}\nx-amz-date:${amzDate}\n`;
  const signedHeaders = 'host;x-amz-content-sha256;x-amz-date';

  // Step 3: Create canonical request
  const canonicalRequest = [
    method,
    path,
    canonicalQuerystring,
    canonicalHeaders,
    signedHeaders,
    payloadHash
  ].join('\n');

  // Step 4: Create string to sign
  const algorithm = 'AWS4-HMAC-SHA256';
  const credentialScope = `${dateStamp}/${region}/${service}/aws4_request`;
  const hashedCanonicalRequest = crypto.createHash('sha256').update(canonicalRequest).digest('hex');

  const stringToSign = [
    algorithm,
    amzDate,
    credentialScope,
    hashedCanonicalRequest
  ].join('\n');

  // Step 5: Calculate signature
  const kDate = sign('AWS4' + SECRET_KEY, dateStamp);
  const kRegion = sign(kDate, region);
  const kService = sign(kRegion, service);
  const kSigning = sign(kService, 'aws4_request');
  const signature = crypto.createHmac('sha256', kSigning).update(stringToSign).digest('hex');

  // Step 6: Create authorization header
  const authorizationHeader = `${algorithm} Credential=${ACCESS_KEY}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;

  console.log('=== Debug Info ===');
  console.log(`Method: ${method}`);
  console.log(`Path: ${path}`);
  console.log(`Query: ${query}`);
  console.log(`Canonical QueryString: ${canonicalQuerystring}`);
  console.log(`Payload Hash: ${payloadHash}`);
  console.log(`Canonical Headers:\n${canonicalHeaders}`);
  console.log(`Signed Headers: ${signedHeaders}`);
  console.log(`\nCanonical Request:\n${canonicalRequest}`);
  console.log(`\nString to Sign:\n${stringToSign}`);
  console.log(`\nAuthorization Header:\n${authorizationHeader}`);
  console.log('\n=== End Debug Info ===\n');

  const headers = {
    'x-amz-date': amzDate,
    'x-amz-content-sha256': payloadHash,
    'Authorization': authorizationHeader
  };

  try {
    const response = await axios.get(`https://${HOST}${path}?${query}`, { headers });
    console.log(`✅ SUCCESS! Status: ${response.status}`);
    console.log(`Data Type: ${typeof response.data}`);
    if (typeof response.data === 'object') {
      console.log(`Found data!`);
      if (Array.isArray(response.data)) {
        console.log(`Array with ${response.data.length} items`);
      }
      console.log(`Sample:`, JSON.stringify(response.data).substring(0, 500));
    }
    return true;
  } catch (error) {
    console.log(`❌ Status: ${error.response?.status}`);
    if (error.response?.data) {
      console.log(`Error:`, JSON.stringify(error.response.data));
    }
    return false;
  }
}

testWithDebug().then(() => process.exit(0));
