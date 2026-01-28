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

async function testRequest(extraHeaders, desc) {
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
    const canonicalHeaders = `host:${HOST}\nx-amz-date:${amzDate}\n`;
    const signedHeaders = 'host;x-amz-date';

    const canonicalRequest = `${method}\n${path}\n${canonicalQuerystring}\n${canonicalHeaders}\n${signedHeaders}\n${payloadHash}`;
    const algorithm = 'AWS4-HMAC-SHA256';
    const credentialScope = `${dateStamp}/${REGION}/${SERVICE}/aws4_request`;
    const stringToSign = `${algorithm}\n${amzDate}\n${credentialScope}\n${crypto.createHash('sha256').update(canonicalRequest).digest('hex')}`;

    const kDate = sign('AWS4' + SECRET_KEY, dateStamp);
    const kRegion = sign(kDate, REGION);
    const kService = sign(kRegion, SERVICE);
    const kSigning = sign(kService, 'aws4_request');
    const signature = crypto.createHmac('sha256', kSigning).update(stringToSign).digest('hex');

    const authorizationHeader = `${algorithm} Credential=${ACCESS_KEY}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;

    const allHeaders = {
      'Host': HOST,
      'x-amz-date': amzDate,
      'Authorization': authorizationHeader,
      ...extraHeaders
    };

    // Explicitly remove User-Agent if not provided
    if (!extraHeaders['User-Agent']) {
      delete allHeaders['User-Agent'];
      delete allHeaders['user-agent'];
    }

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
          console.log(`Data length: ${data.length} chars`);
          if (data.length < 1000) {
            console.log(`Full response:`, data);
          } else {
            try {
              const jsonData = JSON.parse(data);
              if (Array.isArray(jsonData)) {
                console.log(`Array with ${jsonData.length} items`);
                if (jsonData.length > 0) {
                  console.log(`First item:`, JSON.stringify(jsonData[0], null, 2));
                }
              } else {
                console.log(`Data:`, JSON.stringify(jsonData, null, 2).substring(0, 300));
              }
            } catch (e) {
              console.log(`Response preview:`, data.substring(0, 500));
            }
          }
          resolve({ success: true, desc });
        } else if (isHtml && data.includes('Unsupported Browser')) {
          console.log(`⚠️  Status: ${res.statusCode} - "Unsupported Browser" page`);
          resolve({ success: false, desc, status: res.statusCode, reason: 'browser_check' });
        } else if (isHtml) {
          console.log(`⚠️  Status: ${res.statusCode} - Got HTML`);
          resolve({ success: false, desc, status: res.statusCode, reason: 'html' });
        } else if (res.statusCode === 401) {
          console.log(`❌ Status: 401 Unauthorized`);
          resolve({ success: false, desc, status: 401, reason: 'unauthorized' });
        } else {
          console.log(`${res.statusCode >= 500 ? '⚠️' : '❌'} Status: ${res.statusCode}`);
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
  console.log('=== Testing User-Agent Variations ===\n');

  const tests = [
    {
      headers: {},
      desc: 'No User-Agent header'
    },
    {
      headers: { 'User-Agent': 'curl/7.68.0' },
      desc: 'curl User-Agent'
    },
    {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; MSIE 9.0; Windows NT 6.1; Trident/5.0)' },
      desc: 'IE 9 User-Agent'
    },
    {
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' },
      desc: 'Chrome User-Agent'
    },
    {
      headers: { 'User-Agent': 'python-requests/2.28.0' },
      desc: 'Python requests User-Agent'
    },
    {
      headers: { 'User-Agent': 'Java/1.8.0' },
      desc: 'Java User-Agent'
    },
  ];

  for (const test of tests) {
    const result = await testRequest(test.headers, test.desc);
    if (result.success) {
      console.log(`\n🎉🎉🎉 SUCCESS! 🎉🎉🎉`);
      console.log(`Working configuration: ${test.desc}`);
      break;
    }
    await new Promise(resolve => setTimeout(resolve, 1000));
  }

  console.log('\n========================================');
  console.log('Tests completed');
  console.log('========================================\n');
}

runTests();
