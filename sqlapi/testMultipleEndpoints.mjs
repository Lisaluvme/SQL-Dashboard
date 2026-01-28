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

function makeRequest(path, query = '') {
  return new Promise((resolve) => {
    const now = new Date();
    const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '');
    const dateStamp = amzDate.substring(0, 8);

    const method = 'GET';
    const body = '';

    const canonicalQuerystring = query.split('&').filter(Boolean).sort().join('&');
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

    const options = {
      hostname: HOST,
      port: 443,
      path: query ? `${path}?${query}` : path,
      method: method,
      headers: {
        'Host': HOST,
        'x-amz-date': amzDate,
        'Authorization': authorizationHeader
      }
    };

    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => {
        const isJson = data.startsWith('{') || data.startsWith('[');
        const isSuccess = res.statusCode === 200 && isJson;

        console.log(`\n${isSuccess ? '✅' : (res.statusCode === 500 ? '⚠️' : '❌')} ${method} ${path}${query ? '?' + query : ''}`);
        console.log(`   Status: ${res.statusCode}`);

        if (isSuccess) {
          console.log(`   Got JSON data!`);
          try {
            const jsonData = JSON.parse(data);
            if (Array.isArray(jsonData)) {
              console.log(`   Array with ${jsonData.length} items`);
              if (jsonData.length > 0) {
                console.log(`   First item:`, JSON.stringify(jsonData[0]).substring(0, 150));
              }
            } else {
              console.log(`   Data:`, JSON.stringify(jsonData).substring(0, 200));
            }
          } catch (e) {
            console.log(`   Raw data:`, data.substring(0, 200));
          }
          resolve({ path, status: res.statusCode, success: true });
        } else if (res.statusCode === 500 && data.includes('<!DOCTYPE')) {
          console.log(`   Got HTML (server error)`);
          resolve({ path, status: 500, success: false });
        } else {
          console.log(`   Response:`, data.substring(0, 150));
          resolve({ path, status: res.statusCode, success: false });
        }
      });
    });

    req.on('error', (e) => {
      console.log(`\n❌ ${path} - Error: ${e.message}`);
      resolve({ path, error: e.message, success: false });
    });

    req.setTimeout(10000, () => {
      req.destroy();
      console.log(`\n❌ ${path} - Timeout`);
      resolve({ path, error: 'timeout', success: false });
    });

    req.end();
  });
}

async function testEndpoints() {
  console.log('=== Testing Multiple Endpoints ===\n');

  const endpoints = [
    { path: '/', query: '' },
    { path: '/salesinvoice', query: 'offset=0&limit=10' },
    { path: '/customer', query: 'offset=0&limit=10' },
    { path: '/item', query: 'offset=0&limit=10' },
    { path: '/agent', query: 'offset=0&limit=10' },
    { path: '/currency', query: '' },
    { path: '/version', query: '' },
    { path: '/account', query: 'offset=0&limit=10' },
    { path: '/debtor', query: 'offset=0&limit=10' },
    { path: '/creditor', query: 'offset=0&limit=10' },
    { path: '/stock', query: 'offset=0&limit=10' },
    { path: '/SalesInvoice', query: 'offset=0&limit=10' },
    { path: '/Customer', query: 'offset=0&limit=10' },
  ];

  for (const endpoint of endpoints) {
    const result = await makeRequest(endpoint.path, endpoint.query);
    if (result.success) {
      console.log(`\n🎉 SUCCESS! Found working endpoint: ${endpoint.path}`);
      break;
    }
    await new Promise(resolve => setTimeout(resolve, 500));
  }

  console.log('\n========================================');
  console.log('Tests completed');
  console.log('========================================\n');
}

testEndpoints();
