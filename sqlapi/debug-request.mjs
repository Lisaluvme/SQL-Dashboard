import axios from 'axios';
import crypto from 'crypto';

const ACCESS_KEY = '53638dc6c7b9ca1c643df5233680c327.sql.my/ACCOUNTAPI';
const SECRET_KEY = 'a8d10a36bcfe3d33d9d6bb2ffb0daa9ce3712e10188b845a505fb67081355ce04';
const REGION = 'ap-southeast-5';
const SERVICE = 'sqlaccount';

function sign(key, msg) {
  return crypto.createHmac('sha256', key).update(msg).digest();
}

async function makeRequest() {
  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '');
  const dateStamp = amzDate.substring(0, 8);

  const path = '/currency';
  const method = 'GET';
  const host = 'api.sql.my';
  const accessKey = ACCESS_KEY.split('.')[0];

  console.log('=== REQUEST DEBUG INFO ===\n');
  console.log('Method:', method);
  console.log('URL:', `https://${host}${path}`);
  console.log('Host:', host);
  console.log('Access Key:', accessKey);
  console.log('Region:', REGION);
  console.log('Service:', SERVICE);
  console.log('Time (amz-date):', amzDate);
  console.log('Date Stamp:', dateStamp);

  // Canonical request
  const canonicalQuerystring = '';
  const canonicalHeaders = `host:${host}\nx-amz-date:${amzDate}\n`;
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

  console.log('\n=== CANONICAL REQUEST ===');
  console.log(canonicalRequest);

  const algorithm = 'AWS4-HMAC-SHA256';
  const credentialScope = `${dateStamp}/${REGION}/${SERVICE}/aws4_request`;
  const stringToSign = [
    algorithm,
    amzDate,
    credentialScope,
    crypto.createHash('sha256').update(canonicalRequest).digest('hex')
  ].join('\n');

  console.log('\n=== STRING TO SIGN ===');
  console.log(stringToSign);

  const kDate = sign('AWS4' + SECRET_KEY, dateStamp);
  const kRegion = sign(kDate, REGION);
  const kService = sign(kRegion, SERVICE);
  const kSigning = sign(kService, 'aws4_request');
  const signature = crypto.createHmac('sha256', kSigning).update(stringToSign).digest('hex');

  const authorizationHeader = `${algorithm} Credential=${accessKey}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;

  console.log('\n=== AUTHORIZATION HEADER ===');
  console.log(authorizationHeader);

  const headers = {
    'x-amz-date': amzDate,
    'Authorization': authorizationHeader,
    'Content-Type': 'application/json'
  };

  console.log('\n=== HEADERS BEING SENT ===');
  console.log(JSON.stringify(headers, null, 2));

  console.log('\n=== MAKING REQUEST ===\n');

  try {
    const response = await axios({
      method,
      url: `https://${host}${path}`,
      headers,
      timeout: 30000
    });

    console.log('✅ SUCCESS!');
    console.log('Status:', response.status);
    console.log('Data keys:', Object.keys(response.data));
    console.log('Currency count:', response.data.data?.length);
    console.log('\nFirst currency:', response.data.data?.[0]);

  } catch (error) {
    console.log('❌ ERROR');
    console.log('Status:', error.response?.status);
    if (error.response?.status === 502) {
      console.log('\nThe API returned a maintenance page.');
      console.log('If Postman is working, please check:');
      console.log('1. Is Postman showing a fresh request (not cached)?');
      console.log('2. Compare the Authorization header value');
      console.log('3. Check if there are any additional headers in Postman');
    } else {
      console.log('Message:', error.message);
    }
  }

  console.log('\n=== END DEBUG ===\n');
}

makeRequest();
