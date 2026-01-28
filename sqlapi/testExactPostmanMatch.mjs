import axios from 'axios';
import crypto from 'crypto';
import dotenv from 'dotenv';

dotenv.config();

// Exact credentials from Postman
const ACCESS_KEY = '53638dc6c7b9ca1c643df5233680c327.sql.my/ACCOUNTAPI';
const SECRET_KEY = process.env.API_SECRET_KEY;
const HOST = 'api.sql.my';
const SERVICE = 'sqlaccount';
const REGION = 'ap-southeast-5';

function sign(key, msg) {
  return crypto.createHmac('sha256', key).update(msg).digest();
}

async function testExactPostmanRequest() {
  // Match exact Postman request
  const method = 'GET';
  const path = '/area';
  const query = '';
  const body = '';

  // Generate timestamp
  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\\d{3}/g, '');
  const dateStamp = amzDate.substring(0, 8);

  console.log('=== Exact Postman Request Debug ===');
  console.log('Method:', method);
  console.log('Host:', HOST);
  console.log('Path:', path);
  console.log('x-amz-date:', amzDate);
  console.log('Date Stamp:', dateStamp);
  console.log('');

  // Step 1: Create canonical request
  const canonicalUri = path;
  const canonicalQuerystring = '';
  const payloadHash = crypto.createHash('sha256').update(body).digest('hex');
  const canonicalHeaders = `host:${HOST}\\nx-amz-date:${amzDate}\\n`;
  const signedHeaders = 'host;x-amz-date';

  const canonicalRequest = `${method}\\n${canonicalUri}\\n${canonicalQuerystring}\\n${canonicalHeaders}\\n${signedHeaders}\\n${payloadHash}`;

  console.log('=== Canonical Request ===');
  console.log(canonicalRequest);
  console.log('');

  // Step 2: Create string to sign
  const algorithm = 'AWS4-HMAC-SHA256';
  const credentialScope = `${dateStamp}/${REGION}/${SERVICE}/aws4_request`;
  const hashedCanonicalRequest = crypto.createHash('sha256').update(canonicalRequest).digest('hex');
  const stringToSign = `${algorithm}\\n${amzDate}\\n${credentialScope}\\n${hashedCanonicalRequest}`;

  console.log('=== String to Sign ===');
  console.log(stringToSign);
  console.log('');

  // Step 3: Calculate signature
  const kDate = sign('AWS4' + SECRET_KEY, dateStamp);
  const kRegion = sign(kDate, REGION);
  const kService = sign(kRegion, SERVICE);
  const kSigning = sign(kService, 'aws4_request');
  const signature = crypto.createHmac('sha256', kSigning).update(stringToSign).digest('hex');

  console.log('=== Signature ===');
  console.log('Signature:', signature);
  console.log('');

  // Step 4: Create authorization header
  const authorizationHeader = `${algorithm} Credential=${ACCESS_KEY}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;

  console.log('=== Authorization Header ===');
  console.log(authorizationHeader);
  console.log('');

  // Make request
  const headers = {
    'Host': HOST,
    'x-amz-date': amzDate,
    'Authorization': authorizationHeader
  };

  try {
    const response = await axios.get(`https://${HOST}${path}`, {
      headers,
      timeout: 10000,
      responseType: 'text'
    });

    console.log('=== Response ===');
    console.log('Status:', response.status);
    console.log('');

    if (response.data.startsWith('{') || response.data.startsWith('[')) {
      console.log('✅ SUCCESS! Got JSON data!');
      console.log('Response:', response.data.substring(0, 500));
      return true;
    } else {
      console.log('Response:', response.data.substring(0, 300));
      return false;
    }

  } catch (error) {
    console.log('❌ Error:', error.message);
    if (error.response) {
      console.log('   Status:', error.response.status);
      console.log('   Data:', error.response.data.substring(0, 300));

      if (error.response.headers['www-authenticate']) {
        console.log('');
        console.log('=== Expected Signature ===');
        console.log(error.response.headers['www-authenticate']);
      }
    }
    return false;
  }
}

testExactPostmanRequest().then(success => {
  process.exit(success ? 0 : 1);
});
