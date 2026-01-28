import crypto from 'crypto';
import https from 'https';
import dotenv from 'dotenv';

dotenv.config();

const ACCESS_KEY = '53638dc6c7b9ca1c643df5233680c327';
const SECRET_KEY = process.env.API_SECRET_KEY;
const HOST = '53638dc6c7b9ca1c643df5233680c327.sql.my';
const REGION = 'ap-southeast-5';
const SERVICE = 'sqlaccount';

console.log('=== Minimal AWS SigV4 Test ===');
console.log(`Host: ${HOST}`);
console.log(`Access Key: ${ACCESS_KEY}`);
console.log(`Service: ${SERVICE}`);
console.log(`Region: ${REGION}\n`);

const now = new Date();
const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '');
const dateStamp = amzDate.substring(0, 8);

const method = 'GET';
const path = '/salesinvoice';
const query = 'limit=10&offset=0';
const body = '';

// Step 1: Canonical Query String
const canonicalQuerystring = query.split('&').sort().join('&');
console.log(`1. Canonical Query String: ${canonicalQuerystring}`);

// Step 2: Canonical Headers
const payloadHash = crypto.createHash('sha256').update(body).digest('hex');
const canonicalHeaders = `host:${HOST}\nx-amz-date:${amzDate}\n`;
const signedHeaders = 'host;x-amz-date';
console.log(`2. Canonical Headers:\n${canonicalHeaders}`);
console.log(`   Signed Headers: ${signedHeaders}`);
console.log(`   Payload Hash: ${payloadHash}`);

// Step 3: Canonical Request
const canonicalRequest = `${method}\n${path}\n${canonicalQuerystring}\n${canonicalHeaders}\n${signedHeaders}\n${payloadHash}`;
console.log(`\n3. Canonical Request:\n${canonicalRequest}`);

// Step 4: String to Sign
const algorithm = 'AWS4-HMAC-SHA256';
const credentialScope = `${dateStamp}/${REGION}/${SERVICE}/aws4_request`;
const hashedCanonicalRequest = crypto.createHash('sha256').update(canonicalRequest).digest('hex');
const stringToSign = `${algorithm}\n${amzDate}\n${credentialScope}\n${hashedCanonicalRequest}`;
console.log(`\n4. String to Sign:\n${stringToSign}`);

// Step 5: Calculate Signature
function sign(key, msg) {
  return crypto.createHmac('sha256', key).update(msg).digest();
}

const kDate = sign('AWS4' + SECRET_KEY, dateStamp);
const kRegion = sign(kDate, REGION);
const kService = sign(kRegion, SERVICE);
const kSigning = sign(kService, 'aws4_request');
const signature = crypto.createHmac('sha256', kSigning).update(stringToSign).digest('hex');
console.log(`\n5. Signature: ${signature}`);

// Step 6: Authorization Header
const authorizationHeader = `${algorithm} Credential=${ACCESS_KEY}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;
console.log(`\n6. Authorization Header:\n${authorizationHeader}\n`);

// Make HTTPS request
const options = {
  hostname: HOST,
  port: 443,
  path: `${path}?${query}`,
  method: method,
  headers: {
    'Host': HOST,
    'x-amz-date': amzDate,
    'Authorization': authorizationHeader,
    'Content-Type': 'application/json'
  }
};

console.log('=== Sending Request ===');
console.log(`URL: https://${HOST}${path}?${query}\n`);

const req = https.request(options, (res) => {
  console.log(`Response Status: ${res.statusCode}`);
  console.log('Response Headers:');
  for (const [key, value] of Object.entries(res.headers)) {
    console.log(`  ${key}: ${value}`);
  }

  let data = '';
  res.on('data', (chunk) => {
    data += chunk;
  });

  res.on('end', () => {
    console.log('\nResponse Body:');
    if (data.startsWith('{') || data.startsWith('[')) {
      console.log('✅ Got JSON data!');
      console.log(data.substring(0, 500));
    } else if (data.includes('<!DOCTYPE')) {
      console.log('⚠️  Got HTML (web interface)');
      console.log(data.substring(0, 300));
    } else {
      console.log(data.substring(0, 500));
    }
  });
});

req.on('error', (e) => {
  console.error(`❌ Error: ${e.message}`);
});

req.end();
