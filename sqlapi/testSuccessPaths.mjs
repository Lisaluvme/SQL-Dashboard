import axios from 'axios';
import crypto from 'crypto';
import dotenv from 'dotenv';

dotenv.config();

const ACCESS_KEY_RAW = process.env.API_ACCESS_KEY;
const SECRET_KEY = process.env.API_SECRET_KEY;
const ACCESS_KEY = ACCESS_KEY_RAW.split('.')[0];
const HOST = ACCESS_KEY_RAW.split('/')[0];

console.log('=== Testing Successful Path Combinations ===\n');

function sign(key, msg) {
  return crypto.createHmac('sha256', key).update(msg).digest();
}

async function testPath(path) {
  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '');
  const dateStamp = amzDate.substring(0, 8);

  const method = 'GET';
  const query = 'offset=0&limit=10';
  const region = 'ap-southeast-5';
  const service = 'sqlaccount';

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

  console.log(`Testing path: ${path}`);

  try {
    const response = await axios({
      method,
      url: `https://${HOST}${path}?${query}`,
      headers,
      timeout: 15000,
      httpsAgent: false
    });

    console.log(`Status: ${response.status}`);
    console.log(`Content-Type: ${response.headers['content-type']}`);

    if (typeof response.data === 'string') {
      console.log(`Got HTML response (${response.data.length} chars)`);
      console.log(`Preview: ${response.data.substring(0, 300)}...`);
    } else if (typeof response.data === 'object') {
      console.log(`Got JSON response!`);
      if (Array.isArray(response.data)) {
        console.log(`Array with ${response.data.length} items`);
      } else if (response.data.data) {
        console.log(`Object with data property (${response.data.data.length} items)`);
      }
      console.log(`Sample: ${JSON.stringify(response.data).substring(0, 500)}...`);
    }

  } catch (error) {
    console.log(`Error: ${error.message}`);
    if (error.response) {
      console.log(`Status: ${error.response.status}`);
    }
  }

  console.log();
}

async function runTests() {
  await testPath('/ACCOUNTAPI/salesinvoice');
  await testPath('/api/salesinvoice');
  await testPath('/ACCOUNTAPI/salesinvoice?offset=0&limit=10');

  process.exit(0);
}

runTests();
