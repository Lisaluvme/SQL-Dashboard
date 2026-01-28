import axios from 'axios';
import crypto from 'crypto';
import dotenv from 'dotenv';

dotenv.config();

const ACCESS_KEY = '53638dc6c7b9ca1c643df5233680c327';
const SECRET_KEY = process.env.API_SECRET_KEY;
const HOST = '53638dc6c7b9ca1c643df5233680c327.sql.my';

function sign(key, msg) {
  return crypto.createHmac('sha256', key).update(msg).digest();
}

// Test matrix of service names and regions
const SERVICES = ['sqlaccount', 'execute-api', 'api'];
const REGIONS = ['ap-southeast-1', 'ap-southeast-5', 'us-east-1', 'eu-west-1'];

async function testConfig(service, region) {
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
  const credentialScope = `${dateStamp}/${region}/${service}/aws4_request`;
  const stringToSign = `${algorithm}\n${amzDate}\n${credentialScope}\n${crypto.createHash('sha256').update(canonicalRequest).digest('hex')}`;

  const kDate = sign('AWS4' + SECRET_KEY, dateStamp);
  const kRegion = sign(kDate, region);
  const kService = sign(kRegion, service);
  const kSigning = sign(kService, 'aws4_request');
  const signature = crypto.createHmac('sha256', kSigning).update(stringToSign).digest('hex');

  const authorizationHeader = `${algorithm} Credential=${ACCESS_KEY}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;

  const headers = {
    'Host': HOST,
    'x-amz-date': amzDate,
    'Authorization': authorizationHeader
  };

  try {
    const response = await axios.get(`https://${HOST}${path}?${query}`, {
      headers,
      timeout: 8000,
      responseType: 'text'
    });

    const isJson = response.data.startsWith('{') || response.data.startsWith('[');
    const isHtml = response.data.includes('<!DOCTYPE');
    const is500 = response.status === 500;
    const is401 = response.status === 401;

    let result = '';
    if (isJson) {
      result = `✅ SUCCESS - Got JSON!`;
      console.log(`${'✅'.padEnd(4)} Service: ${service.padEnd(15)} Region: ${region.padEnd(15)} Status: ${response.status} - SUCCESS!`);
      if (response.data.length < 500) {
        console.log(`   Data: ${response.data}`);
      } else {
        try {
          const json = JSON.parse(response.data);
          console.log(`   ${Array.isArray(json) ? `Array with ${json.length} items` : 'Object response'}`);
        } catch (e) {
          console.log(`   Response length: ${response.data.length} chars`);
        }
      }
      return { service, region, success: true };
    } else if (is401) {
      result = `❌ 401 Unauthorized`;
      console.log(`${'❌'.padEnd(4)} Service: ${service.padEnd(15)} Region: ${region.padEnd(15)} Status: ${response.status} Unauthorized`);
      return { service, region, success: false, status: 401 };
    } else if (is500 && isHtml) {
      result = `⚠️  500 - Web interface`;
      console.log(`${'⚠️'.padEnd(4)} Service: ${service.padEnd(15)} Region: ${region.padEnd(15)} Status: ${response.status} - HTML/Web interface`);
      return { service, region, success: false, status: 500, reason: 'web-interface' };
    } else {
      result = `Status: ${response.status}`;
      console.log(`${'❓'.padEnd(4)} Service: ${service.padEnd(15)} Region: ${region.padEnd(15)} Status: ${response.status}`);
      return { service, region, success: false, status: response.status };
    }

  } catch (error) {
    const status = error.response?.status || 'ERR';
    console.log(`${'❌'.padEnd(4)} Service: ${service.padEnd(15)} Region: ${region.padEnd(15)} Status: ${status}`);
    return { service, region, success: false, error: error.message };
  }
}

async function runTests() {
  console.log('=== Testing Service/Region Matrix ===\n');
  console.log(`Testing ${SERVICES.length} services × ${REGIONS.length} regions = ${SERVICES.length * REGIONS.length} combinations\n`);
  console.log('Host:', HOST);
  console.log('Access Key:', ACCESS_KEY);
  console.log('');

  let successFound = false;

  for (const service of SERVICES) {
    for (const region of REGIONS) {
      const result = await testConfig(service, region);
      if (result.success) {
        successFound = true;
        console.log(`\n🎉🎉🎉 FOUND WORKING CONFIG! 🎉🎉🎉`);
        console.log(`Service: ${service}`);
        console.log(`Region: ${region}`);
        break;
      }
      await new Promise(resolve => setTimeout(resolve, 500));
    }
    if (successFound) break;
  }

  console.log('\n========================================');
  console.log('Tests completed');
  console.log('========================================\n');
}

runTests();
