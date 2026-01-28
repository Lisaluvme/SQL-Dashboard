import crypto from 'crypto';
import https from 'https';
import dotenv from 'dotenv';

dotenv.config();

const ACCESS_KEY = '53638dc6c7b9ca1c643df5233680c327';
const SECRET_KEY = process.env.API_SECRET_KEY;
const HOST = '53638dc6c7b9ca1c643df5233680c327.sql.my';
const REGION = 'ap-southeast-5';
const SERVICE = 'sqlaccount';

function sign(key, msg) {
  return crypto.createHmac('sha256', key).update(msg).digest();
}

async function testWithHeaders(headers, desc) {
  return new Promise((resolve) => {
    const now = new Date();
    const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '');
    const dateStamp = amzDate.substring(0, 8);

    const method = 'GET';
    const path = '/salesinvoice';
    const query = 'limit=10&offset=0';
    const body = '';

    const canonicalQuerystring = query.split('&').sort().join('&');
    const payloadHash = crypto.createHash('sha256').update(body).digest('hex');

    // Build canonical headers with custom headers
    let allHeaders = {
      'host': HOST,
      'x-amz-date': amzDate,
      ...headers
    };

    // Sort headers for canonical string
    const headerNames = Object.keys(allHeaders).sort();
    let canonicalHeadersStr = '';
    let signedHeadersStr = '';

    for (const name of headerNames) {
      canonicalHeadersStr += `${name}:${allHeaders[name]}\n`;
      if (signedHeadersStr) signedHeadersStr += ';';
      signedHeadersStr += name;
    }

    const canonicalRequest = `${method}\n${path}\n${canonicalQuerystring}\n${canonicalHeadersStr}\n${signedHeadersStr}\n${payloadHash}`;
    const algorithm = 'AWS4-HMAC-SHA256';
    const credentialScope = `${dateStamp}/${REGION}/${SERVICE}/aws4_request`;
    const stringToSign = `${algorithm}\n${amzDate}\n${credentialScope}\n${crypto.createHash('sha256').update(canonicalRequest).digest('hex')}`;

    const kDate = sign('AWS4' + SECRET_KEY, dateStamp);
    const kRegion = sign(kDate, REGION);
    const kService = sign(kRegion, SERVICE);
    const kSigning = sign(kService, 'aws4_request');
    const signature = crypto.createHmac('sha256', kSigning).update(stringToSign).digest('hex');

    const authorizationHeader = `${algorithm} Credential=${ACCESS_KEY}/${credentialScope}, SignedHeaders=${signedHeadersStr}, Signature=${signature}`;

    // Add authorization to headers
    allHeaders['Authorization'] = authorizationHeader;

    const options = {
      hostname: HOST,
      port: 443,
      path: `${path}?${query}`,
      method: method,
      headers: allHeaders
    };

    console.log(`\n--- Testing: ${desc} ---`);

    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => {
        const isJson = data.startsWith('{') || data.startsWith('[');
        const isSuccess = res.statusCode === 200 && isJson;
        const isHtml = data.includes('<!DOCTYPE') || data.includes('<html');

        if (isSuccess) {
          console.log(`✅ Status: ${res.statusCode} - Got JSON data!`);
          try {
            const jsonData = JSON.parse(data);
            if (Array.isArray(jsonData)) {
              console.log(`   Array with ${jsonData.length} items`);
              if (jsonData.length > 0) {
                console.log(`   First item:`, JSON.stringify(jsonData[0]).substring(0, 200));
              }
            } else {
              console.log(`   Data:`, JSON.stringify(jsonData).substring(0, 300));
            }
          } catch (e) {
            console.log(`   Raw:`, data.substring(0, 300));
          }
          resolve({ success: true, desc });
        } else if (isHtml) {
          console.log(`⚠️  Status: ${res.statusCode} - Got HTML (web interface)`);
          resolve({ success: false, desc, status: res.statusCode });
        } else {
          console.log(`❌ Status: ${res.statusCode}`);
          console.log(`   Response:`, data.substring(0, 200));
          resolve({ success: false, desc, status: res.statusCode });
        }
      });
    });

    req.on('error', (e) => {
      console.log(`❌ Error: ${e.message}`);
      resolve({ success: false, desc, error: e.message });
    });

    req.setTimeout(10000, () => {
      req.destroy();
      console.log(`❌ Timeout`);
      resolve({ success: false, desc, error: 'timeout' });
    });

    req.end();
  });
}

async function runTests() {
  console.log('=== Testing with Different Headers ===\n');

  const tests = [
    {
      headers: { 'Accept': 'application/json' },
      desc: 'Accept: application/json'
    },
    {
      headers: { 'Accept': 'application/json', 'User-Agent': 'PostmanRuntime/7.32.1' },
      desc: 'Accept + Postman User-Agent'
    },
    {
      headers: { 'Accept': 'application/json', 'User-Agent': 'SQLAccountAPI/1.0' },
      desc: 'Accept + Custom User-Agent'
    },
    {
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      desc: 'Content-Type + Accept'
    },
    {
      headers: { 'x-api-version': '1.0', 'Accept': 'application/json' },
      desc: 'API Version + Accept'
    },
    {
      headers: { 'X-Requested-With': 'XMLHttpRequest', 'Accept': 'application/json' },
      desc: 'XMLHttpRequest + Accept'
    },
    {
      headers: { 'User-Agent': 'axios/1.0.0', 'Accept': 'application/json' },
      desc: 'Axios User-Agent'
    },
  ];

  for (const test of tests) {
    const result = await testWithHeaders(test.headers, test.desc);
    if (result.success) {
      console.log(`\n🎉 SUCCESS with: ${test.desc}`);
      break;
    }
    await new Promise(resolve => setTimeout(resolve, 1000));
  }

  console.log('\n========================================');
  console.log('Tests completed');
  console.log('========================================\n');
}

runTests();
