import axios from 'axios';
import crypto from 'crypto';
import dotenv from 'dotenv';

dotenv.config();

const ACCESS_KEY = '53638dc6c7b9ca1c643df5233680c327';
const SECRET_KEY = process.env.API_SECRET_KEY;

// Test if api.sql.my is working
async function testAPIGateway() {
  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '');
  const dateStamp = amzDate.substring(0, 8);

  const method = 'GET';
  const host = 'api.sql.my';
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
    console.log('=== Testing api.sql.my ===');
    console.log('Time:', new Date().toISOString());
    console.log('');

    const response = await axios.get(`https://${host}${path}?${query}`, {
      headers,
      timeout: 10000,
      responseType: 'text'
    });

    console.log(`Status: ${response.status}`);

    if (response.data.includes('Maintenance') || response.data.includes('unexpected issues')) {
      console.log('⚠️  Still in maintenance mode');
      return false;
    } else if (response.data.startsWith('{') || response.data.startsWith('[')) {
      console.log('✅ Got JSON data!');
      console.log('Response:', response.data.substring(0, 500));
      return true;
    } else {
      console.log('Response preview:', response.data.substring(0, 300));
      return false;
    }

  } catch (error) {
    console.log(`❌ Error: ${error.message}`);
    if (error.response) {
      console.log(`   Status: ${error.response.status}`);
      if (error.response.data && error.response.data.includes('Maintenance')) {
        console.log('   Reason: Maintenance mode');
      }
    }
    return false;
  }
}

function sign(key, msg) {
  return crypto.createHmac('sha256', key).update(msg).digest();
}

testAPIGateway().then(success => {
  if (success) {
    console.log('\n🎉 API IS WORKING!');
  } else {
    console.log('\n❌ API not accessible');
  }
  process.exit(success ? 0 : 1);
});
