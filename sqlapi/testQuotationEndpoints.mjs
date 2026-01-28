import axios from 'axios';
import crypto from 'crypto';
import dotenv from 'dotenv';

dotenv.config();

const ACCESS_KEY = '53638dc6c7b9ca1c643df5233680c327.sql.my/ACCOUNTAPI';
const SECRET_KEY = process.env.API_SECRET_KEY;
const HOST = 'api.sql.my';
const REGION = 'ap-southeast-5';
const SERVICE = 'sqlaccount';

function sign(key, msg) {
  return crypto.createHmac('sha256', key).update(msg).digest();
}

async function testEndpoint(path, query = '') {
  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\\d{3}/g, '');
  const dateStamp = amzDate.substring(0, 8);

  const canonicalUri = path;
  let canonicalQuerystring = '';
  if (query) {
    const params = query.split('&');
    const kvPairs = params.map(p => p.split('='));
    const sorted = kvPairs.sort(([a], [b]) => a.localeCompare(b));
    canonicalQuerystring = sorted
      .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v || '')}`)
      .join('&');
  }

  const payloadHash = crypto.createHash('sha256').update('').digest('hex');
  const canonicalHeaders = `host:${HOST}
x-amz-date:${amzDate}
`;
  const signedHeaders = 'host;x-amz-date';
  const canonicalRequest = [ 'GET', canonicalUri, canonicalQuerystring, canonicalHeaders, signedHeaders, payloadHash ].join('\n');

  const algorithm = 'AWS4-HMAC-SHA256';
  const credentialScope = `${dateStamp}/${REGION}/${SERVICE}/aws4_request`;
  const stringToSign = [ algorithm, amzDate, credentialScope, crypto.createHash('sha256').update(canonicalRequest).digest('hex') ].join('\n');

  const kDate = sign('AWS4' + SECRET_KEY, dateStamp);
  const kRegion = sign(kDate, REGION);
  const kService = sign(kRegion, SERVICE);
  const kSigning = sign(kService, 'aws4_request');
  const signature = crypto.createHmac('sha256', kSigning).update(stringToSign).digest('hex');

  const authorizationHeader = `${algorithm} Credential=${ACCESS_KEY}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;

  const headers = {
    'Host': HOST,
    'x-amz-date': amzDate,
    'Authorization': authorizationHeader
  };

  try {
    const response = await axios.get(`https://${HOST}${path}${query ? '?' + query : ''}`, {
      headers,
      timeout: 10000,
      responseType: 'text',
      validateStatus: () => true
    });

    const isJson = response.data.startsWith('{') || response.data.startsWith('[');
    return {
      path,
      status: response.status,
      success: isJson && response.status === 200,
      dataPreview: isJson ? response.data.substring(0, 150) : response.data.substring(0, 150)
    };
  } catch (error) {
    return {
      path,
      status: 'ERROR',
      success: false,
      error: error.message
    };
  }
}

async function findQuotationEndpoint() {
  console.log('=== Searching for Quotation Endpoints ===\n');

  const possibleEndpoints = [
    '/quotation',
    '/salesquotation',
    '/DebitNote',
    '/CreditNote',
    '/DeliveryOrder',
    '/salesorder',
    '/SalesOrder'
  ];

  let workingEndpoints = [];

  for (const path of possibleEndpoints) {
    console.log(`Testing ${path}...`);
    const result = await testEndpoint(path, 'offset=0&limit=5');

    if (result.success) {
      console.log(`  ✅ WORKS! Status: ${result.status}`);
      console.log(`  Data: ${result.dataPreview}...`);
      workingEndpoints.push(path);
    } else {
      console.log(`  ❌ Status: ${result.status}`);
    }
    console.log('');

    await new Promise(resolve => setTimeout(resolve, 500));
  }

  console.log('=== SUMMARY ===');
  if (workingEndpoints.length > 0) {
    console.log('Found working quotation endpoints:');
    workingEndpoints.forEach(p => console.log(`  ✅ ${p}`));
  } else {
    console.log('No quotation endpoints found.');
    console.log('Will need to create quotations using Sales Invoice or check documentation.');
  }
}

findQuotationEndpoint();
