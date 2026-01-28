import dotenv from 'dotenv';
import axios from 'axios';
import crypto from 'crypto';

dotenv.config();

function sign(key, msg) {
  return crypto.createHmac('sha256', key).update(msg).digest();
}

async function checkAPIStatus() {
  const accessKeyRaw = process.env.API_ACCESS_KEY;
  const secretKey = process.env.API_SECRET_KEY;
  const host = 'api.sql.my';
  const service = 'execute-api';
  const region = 'ap-southeast-1';

  let accessKey;
  if (accessKeyRaw && accessKeyRaw.includes('/')) {
    const parts = accessKeyRaw.split('/');
    const keyPart = parts[0];
    accessKey = keyPart.includes('.') ? keyPart.split('.')[0] : keyPart;
  } else {
    accessKey = accessKeyRaw;
  }

  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '');
  const dateStamp = amzDate.substring(0, 8);

  const path = '/account';
  const query = 'offset=0&limit=1';
  const method = 'GET';

  const canonicalQuerystring = query.split('&').sort().join('&');
  const canonicalHeaders = `host:${host}\nx-amz-date:${amzDate}\n`;
  const signedHeaders = 'host;x-amz-date';
  const payloadHash = crypto.createHash('sha256').update('').digest('hex');

  const canonicalRequest = [method, path, canonicalQuerystring, canonicalHeaders, signedHeaders, payloadHash].join('\n');
  const algorithm = 'AWS4-HMAC-SHA256';
  const credentialScope = `${dateStamp}/${region}/${service}/aws4_request`;
  const stringToSign = [algorithm, amzDate, credentialScope, crypto.createHash('sha256').update(canonicalRequest).digest('hex')].join('\n');

  const kDate = sign('AWS4' + secretKey, dateStamp);
  const kRegion = sign(kDate, region);
  const kService = sign(kRegion, service);
  const kSigning = sign(kService, 'aws4_request');
  const signature = crypto.createHmac('sha256', kSigning).update(stringToSign).digest('hex');

  const authorizationHeader = `${algorithm} Credential=${accessKey}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;

  try {
    const response = await axios({
      method,
      url: `https://${host}${path}?${query}`,
      headers: {
        'x-amz-date': amzDate,
        'x-amz-content-sha256': payloadHash,
        'Authorization': authorizationHeader,
        'Content-Type': 'application/json'
      },
      timeout: 10000
    });

    console.log('✅ API is ONLINE and working!');
    console.log(`   Status: ${response.status}`);
    console.log(`   Data: Received ${response.data.data?.length || 0} accounts`);
    return true;
  } catch (error) {
    if (error.response?.status === 502) {
      console.log('❌ API is OFFLINE (Maintenance Mode)');
      console.log('   The SQL.com.my API is currently undergoing maintenance.');
      console.log('   Please try again later.');
    } else if (error.response?.status === 403) {
      console.log('❌ API Authentication Failed');
      console.log('   Please check your API credentials in .env file');
    } else {
      console.log(`❌ API Error: ${error.message}`);
    }
    return false;
  }
}

// Run the check
console.log('Checking SQL.com.my API Status...\n');
checkAPIStatus().then(isOnline => {
  console.log('\n' + '='.repeat(50));
  if (isOnline) {
    console.log('🎉 Your dashboard is ready to display real data!');
    console.log('👉 Open http://localhost:3000 in your browser');
  } else {
    console.log('⏳  Waiting for API to come back online...');
    console.log('📡  You can test again by running: node check-api-status.mjs');
  }
  console.log('='.repeat(50));
  process.exit(isOnline ? 0 : 1);
});
