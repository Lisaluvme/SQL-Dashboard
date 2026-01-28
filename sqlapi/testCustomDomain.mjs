import axios from 'axios';
import crypto from 'crypto';
import dotenv from 'dotenv';

dotenv.config();

const ACCESS_KEY_RAW = process.env.API_ACCESS_KEY;
const SECRET_KEY = process.env.API_SECRET_KEY;

// Extract the numeric key and the full custom domain
// Format: 53638dc6c7b9ca1c643df5233680c327.sql.my/ACCOUNTAPI
const ACCESS_KEY = ACCESS_KEY_RAW.split('.')[0];  // 53638dc6c7b9ca1c643df5233680c327
const FULL_HOST = ACCESS_KEY_RAW.split('/')[0];   // 53638dc6c7b9ca1c643df5233680c327.sql.my

console.log('=== Testing Custom Domain Endpoint ===');
console.log(`Access Key: ${ACCESS_KEY}`);
console.log(`Full Host: ${FULL_HOST}`);
console.log(`Service: sqlaccount`);
console.log(`Region: ap-southeast-5\n`);

function sign(key, msg) {
  return crypto.createHmac('sha256', key).update(msg).digest();
}

async function testEndpoint() {
  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '');
  const dateStamp = amzDate.substring(0, 8);

  const path = '/salesinvoice';
  const query = 'offset=0&limit=10';
  const method = 'GET';
  const region = 'ap-southeast-5';
  const service = 'sqlaccount';

  // Canonical request
  const canonicalQuerystring = query.split('&').sort().join('&');
  const canonicalHeaders = `host:${FULL_HOST}\nx-amz-date:${amzDate}\n`;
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

  // String to sign
  const algorithm = 'AWS4-HMAC-SHA256';
  const credentialScope = `${dateStamp}/${region}/${service}/aws4_request`;
  const stringToSign = [
    algorithm,
    amzDate,
    credentialScope,
    crypto.createHash('sha256').update(canonicalRequest).digest('hex')
  ].join('\n');

  // Calculate signature
  const kDate = sign('AWS4' + SECRET_KEY, dateStamp);
  const kRegion = sign(kDate, region);
  const kServiceVal = sign(kRegion, service);
  const kSigning = sign(kServiceVal, 'aws4_request');
  const signature = crypto.createHmac('sha256', kSigning).update(stringToSign).digest('hex');

  const authorizationHeader = `${algorithm} Credential=${ACCESS_KEY}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;

  const headers = {
    'x-amz-date': amzDate,
    'x-amz-content-sha256': payloadHash,
    'Authorization': authorizationHeader,
    'Content-Type': 'application/json'
  };

  console.log(`Sending signed request to: https://${FULL_HOST}${path}?${query}\n`);

  try {
    const response = await axios({
      method,
      url: `https://${FULL_HOST}${path}?${query}`,
      headers,
      timeout: 30000,
      httpsAgent: false
    });

    console.log('✅ SUCCESS!');
    console.log(`Status: ${response.status}`);
    console.log(`Data Type: ${Array.isArray(response.data) ? 'Array' : typeof response.data}`);

    if (Array.isArray(response.data)) {
      console.log(`\nFound ${response.data.length} items`);
      if (response.data.length > 0) {
        console.log('\nFirst item:');
        console.log(JSON.stringify(response.data[0], null, 2));
      }
    } else if (typeof response.data === 'object') {
      console.log('\nResponse data:');
      console.log(JSON.stringify(response.data, null, 2).substring(0, 1000));
    }

  } catch (error) {
    console.error('❌ ERROR:', error.message);
    if (error.response) {
      console.error(`Status: ${error.response.status}`);
      const responseText = typeof error.response.data === 'string'
        ? error.response.data.substring(0, 500)
        : JSON.stringify(error.response.data).substring(0, 500);
      console.error('\nResponse preview:', responseText);
    }
  }

  process.exit(0);
}

testEndpoint();
