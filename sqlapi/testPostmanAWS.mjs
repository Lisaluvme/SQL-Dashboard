import axios from 'axios';
import crypto from 'crypto';
import dotenv from 'dotenv';

dotenv.config();

const ACCESS_KEY = process.env.API_ACCESS_KEY.split('.')[0];  // Just the numeric part
const SECRET_KEY = process.env.API_SECRET_KEY;
const HOST = process.env.API_ACCESS_KEY.split('/')[0];  // Full custom domain

console.log('=== Testing Postman-style AWS Signature ===\n');
console.log(`Access Key: ${ACCESS_KEY}`);
console.log(`Host: ${HOST}`);
console.log(`Service: execute-api`);
console.log(`Region: ap-southeast-1\n`);

function sign(key, msg) {
  return crypto.createHmac('sha256', key).update(msg).digest();
}

async function testPostmanStyle() {
  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '');
  const dateStamp = amzDate.substring(0, 8);

  // Postman AWS Signature uses:
  // - Service: execute-api (default for API Gateway)
  // - Region: ap-southeast-1 (Singapore)
  const method = 'GET';
  const path = '/salesinvoice';
  const query = 'offset=0&limit=10';
  const region = 'ap-southeast-1';
  const service = 'execute-api';
  const body = '';

  // Canonical request
  const canonicalQuerystring = query.split('&').sort().join('&');
  const payloadHash = crypto.createHash('sha256').update(body).digest('hex');
  const canonicalHeaders = `host:${HOST}\nx-amz-date:${amzDate}\nx-amz-security-token:${SECRET_KEY}\n`;
  const signedHeaders = 'host;x-amz-date;x-amz-security-token';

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
  const kService = sign(kRegion, service);
  const kSigning = sign(kService, 'aws4_request');
  const signature = crypto.createHmac('sha256', kSigning).update(stringToSign).digest('hex');

  const authorizationHeader = `${algorithm} Credential=${ACCESS_KEY}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;

  const headers = {
    'x-amz-date': amzDate,
    'x-amz-security-token': SECRET_KEY,
    'Authorization': authorizationHeader
  };

  console.log('Sending request with Postman-style AWS Signature...\n');

  try {
    const response = await axios.get(`https://${HOST}${path}?${query}`, {
      headers,
      timeout: 15000
    });

    console.log(`✅ Status: ${response.status}`);

    if (typeof response.data === 'object' && !response.data.error) {
      console.log(`\n🎉 SUCCESS! Got JSON data!`);

      if (Array.isArray(response.data)) {
        console.log(`Array with ${response.data.length} items`);
        if (response.data.length > 0) {
          console.log(`\nFirst item:`);
          console.log(JSON.stringify(response.data[0], null, 2));
        }
      } else if (response.data.data) {
        console.log(`Data array with ${response.data.data.length} items`);
      }

      console.log(`\nFull response sample:`, JSON.stringify(response.data).substring(0, 500));
    } else if (typeof response.data === 'string' && response.data.includes('<!DOCTYPE')) {
      console.log(`Got HTML (web interface)`);
    } else {
      console.log(`Response:`, JSON.stringify(response.data).substring(0, 300));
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

testPostmanStyle().then(() => process.exit(0));
