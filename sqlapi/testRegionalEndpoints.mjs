import axios from 'axios';
import crypto from 'crypto';
import dotenv from 'dotenv';

dotenv.config();

const ACCESS_KEY = '53638dc6c7b9ca1c643df5233680c327';
const SECRET_KEY = process.env.API_SECRET_KEY;

function sign(key, msg) {
  return crypto.createHmac('sha256', key).update(msg).digest();
}

// Try different possible endpoint formats
const ENDPOINTS = [
  'https://api.sql.my',
  'https://ap-southeast-1.api.sql.my',
  'https://ap-southeast-5.api.sql.my',
  'https://gateway.sql.my',
  'https://sqlaccounting.api.sql.my',
  'https://53638dc6c7b9ca1c643df5233680c327.sql.my',
  'https://53638dc6c7b9ca1c643df5233680c327.api.sql.my',
];

async function testEndpoint(endpoint) {
  const host = endpoint.replace('https://', '').replace('/', '');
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
  const canonicalHeaders = `host:${host}\nx-amz-date:${amzDate}\n`;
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
    'Host': host,
    'x-amz-date': amzDate,
    'Authorization': authorizationHeader
  };

  try {
    const response = await axios.get(`${endpoint}${path}?${query}`, {
      headers,
      timeout: 8000,
      responseType: 'text',
      validateStatus: () => true // Accept all status codes
    });

    const isJson = response.data.startsWith('{') || response.data.startsWith('[');
    const isHtml = response.data.includes('<!DOCTYPE');
    const isMaintenance = response.data.includes('Maintenance') || response.data.includes('unexpected issues');

    let symbol, message;
    if (isJson) {
      symbol = '✅';
      message = 'Got JSON!';
    } else if (isMaintenance) {
      symbol = '⚠️';
      message = 'Maintenance';
    } else if (isHtml) {
      symbol = '⚠️';
      message = 'HTML';
    } else if (response.status === 401) {
      symbol = '❌';
      message = '401 Unauthorized';
    } else if (response.status === 404) {
      symbol = '❌';
      message = '404 Not Found';
    } else {
      symbol = '❓';
      message = `Status ${response.status}`;
    }

    console.log(`${symbol} ${endpoint.padEnd(50)} ${message}`);

    if (isJson) {
      console.log(`   Data: ${response.data.substring(0, 300)}`);
      return { endpoint, success: true };
    }

    return { endpoint, success: false, status: response.status };

  } catch (error) {
    const status = error.response?.status || error.code || 'ERR';
    const symbol = status === 'ENOTFOUND' ? '❌' : '⚠️';
    console.log(`${symbol} ${endpoint.padEnd(50)} ${status} - ${error.message}`);
    return { endpoint, success: false, error: error.message };
  }
}

async function runTests() {
  console.log('=== Testing Different Endpoint Formats ===\n');
  console.log(`Testing ${ENDPOINTS.length} possible endpoints\n`);
  console.log('Time:', new Date().toISOString());
  console.log('');

  for (const endpoint of ENDPOINTS) {
    const result = await testEndpoint(endpoint);
    if (result.success) {
      console.log(`\n🎉🎉🎉 SUCCESS! 🎉🎉🎉`);
      console.log(`Working endpoint: ${endpoint}`);
      break;
    }
    await new Promise(resolve => setTimeout(resolve, 500));
  }

  console.log('\n========================================');
  console.log('Tests completed');
  console.log('========================================\n');
}

runTests();
