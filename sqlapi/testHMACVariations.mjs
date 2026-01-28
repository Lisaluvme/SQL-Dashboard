import crypto from 'crypto';
import https from 'https';
import dotenv from 'dotenv';

dotenv.config();

const ACCESS_KEY = '53638dc6c7b9ca1c643df5233680c327';
const SECRET_KEY = process.env.API_SECRET_KEY;
const HOST = '53638dc6c7b9ca1c643df5233680c327.sql.my';

// Test different HMAC key derivation approaches
async function testVariation(variationName, getSignature) {
  return new Promise((resolve) => {
    const now = new Date();
    const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '');
    const dateStamp = amzDate.substring(0, 8);

    const method = 'GET';
    const path = '/salesinvoice';
    const query = 'limit=10&offset=0';
    const region = 'ap-southeast-5';
    const service = 'sqlaccount';
    const body = '';

    const canonicalQuerystring = query.split('&').sort().join('&');
    const payloadHash = crypto.createHash('sha256').update(body).digest('hex');
    const canonicalHeaders = `host:${HOST}\nx-amz-date:${amzDate}\n`;
    const signedHeaders = 'host;x-amz-date';

    const canonicalRequest = `${method}\n${path}\n${canonicalQuerystring}\n${canonicalHeaders}\n${signedHeaders}\n${payloadHash}`;
    const algorithm = 'AWS4-HMAC-SHA256';
    const credentialScope = `${dateStamp}/${region}/${service}/aws4_request`;
    const stringToSign = `${algorithm}\n${amzDate}\n${credentialScope}\n${crypto.createHash('sha256').update(canonicalRequest).digest('hex')}`;

    const { authorizationHeader, headers } = getSignature(stringToSign, dateStamp, region, service, amzDate);

    const allHeaders = {
      'Host': HOST,
      'x-amz-date': amzDate,
      ...headers,
      'Authorization': authorizationHeader
    };

    const options = {
      hostname: HOST,
      port: 443,
      path: `${path}?${query}`,
      method: method,
      headers: allHeaders
    };

    console.log(`--- ${variationName} ---`);

    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', (c) => { data += c; });
      res.on('end', () => {
        if (data === '{"error":{"message":"Unauthorized."}}') {
          console.log(`❌ 401 Unauthorized`);
          resolve(false);
        } else if (data.startsWith('{') || data.startsWith('[')) {
          console.log(`✅ SUCCESS - Got JSON!`);
          console.log(`Data: ${data.substring(0, 300)}`);
          resolve(true);
        } else {
          console.log(`Status: ${res.statusCode}`);
          console.log(`Response: ${data.substring(0, 200)}`);
          resolve(false);
        }
      });
    });

    req.on('error', (e) => { console.log(`Error: ${e.message}`); resolve(false); });
    req.setTimeout(10000, () => { req.destroy(); console.log('Timeout'); resolve(false); });
    req.end();
  });
}

function sign(key, msg) {
  return crypto.createHmac('sha256', key).update(msg).digest();
}

// Variation 1: Standard AWS SigV4
function v1_standard(stringToSign, dateStamp, region, service, amzDate) {
  const kDate = sign('AWS4' + SECRET_KEY, dateStamp);
  const kRegion = sign(kDate, region);
  const kService = sign(kRegion, service);
  const kSigning = sign(kService, 'aws4_request');
  const signature = crypto.createHmac('sha256', kSigning).update(stringToSign).digest('hex');

  const authorizationHeader = `AWS4-HMAC-SHA256 Credential=${ACCESS_KEY}/${dateStamp}/${region}/${service}/aws4_request, SignedHeaders=host;x-amz-date, Signature=${signature}`;

  return { authorizationHeader, headers: {} };
}

// Variation 2: Don't use AWS4 prefix
function v2_noPrefix(stringToSign, dateStamp, region, service, amzDate) {
  const kDate = sign(SECRET_KEY, dateStamp);
  const kRegion = sign(kDate, region);
  const kService = sign(kRegion, service);
  const kSigning = sign(kService, 'aws4_request');
  const signature = crypto.createHmac('sha256', kSigning).update(stringToSign).digest('hex');

  const authorizationHeader = `AWS4-HMAC-SHA256 Credential=${ACCESS_KEY}/${dateStamp}/${region}/${service}/aws4_request, SignedHeaders=host;x-amz-date, Signature=${signature}`;

  return { authorizationHeader, headers: {} };
}

// Variation 3: Direct HMAC without key derivation
function v3_directHMAC(stringToSign, dateStamp, region, service, amzDate) {
  const signature = crypto.createHmac('sha256', SECRET_KEY).update(stringToSign).digest('hex');
  const authorizationHeader = `AWS4-HMAC-SHA256 Credential=${ACCESS_KEY}/${dateStamp}/${region}/${service}/aws4_request, SignedHeaders=host;x-amz-date, Signature=${signature}`;
  return { authorizationHeader, headers: {} };
}

// Variation 4: Include session token
function v4_withSession(stringToSign, dateStamp, region, service, amzDate) {
  const kDate = sign('AWS4' + SECRET_KEY, dateStamp);
  const kRegion = sign(kDate, region);
  const kService = sign(kRegion, service);
  const kSigning = sign(kService, 'aws4_request');
  const signature = crypto.createHmac('sha256', kSigning).update(stringToSign).digest('hex');

  const authorizationHeader = `AWS4-HMAC-SHA256 Credential=${ACCESS_KEY}/${dateStamp}/${region}/${service}/aws4_request, SignedHeaders=host;x-amz-date, Signature=${signature}`;

  return {
    authorizationHeader,
    headers: { 'x-amz-security-token': SECRET_KEY }
  };
}

// Variation 5: Use full access key in credential
function v5_fullKey(stringToSign, dateStamp, region, service, amzDate) {
  const fullAccessKey = '53638dc6c7b9ca1c643df5233680c327.sql.my/ACCOUNTAPI';

  const kDate = sign('AWS4' + SECRET_KEY, dateStamp);
  const kRegion = sign(kDate, region);
  const kService = sign(kRegion, service);
  const kSigning = sign(kService, 'aws4_request');
  const signature = crypto.createHmac('sha256', kSigning).update(stringToSign).digest('hex');

  const authorizationHeader = `AWS4-HMAC-SHA256 Credential=${fullAccessKey}/${dateStamp}/${region}/${service}/aws4_request, SignedHeaders=host;x-amz-date, Signature=${signature}`;

  return { authorizationHeader, headers: {} };
}

async function runTests() {
  console.log('=== Testing HMAC Signature Variations ===\n');

  const variations = [
    ['Standard AWS SigV4', v1_standard],
    ['Without AWS4 prefix', v2_noPrefix],
    ['Direct HMAC', v3_directHMAC],
    ['With session token', v4_withSession],
    ['Full access key', v5_fullKey],
  ];

  for (const [name, func] of variations) {
    const success = await testVariation(name, func);
    if (success) {
      console.log(`\n🎉 SUCCESS with: ${name}`);
      process.exit(0);
    }
    await new Promise(resolve => setTimeout(resolve, 1000));
  }

  console.log('\n❌ All variations failed');
  process.exit(1);
}

runTests();
