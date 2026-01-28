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

async function testSigV4() {
  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '');
  const dateStamp = amzDate.substring(0, 8);

  const method = 'GET';
  const path = '/salesinvoice';
  const query = 'limit=10&offset=0';
  const region = 'ap-southeast-5';
  const service = 'sqlaccount';
  const body = '';

  // Include x-amz-content-sha256 in signed headers
  const payloadHash = crypto.createHash('sha256').update(body).digest('hex');
  const canonicalHeaders = `host:${HOST}\nx-amz-content-sha256:${payloadHash}\nx-amz-date:${amzDate}\n`;
  const signedHeaders = 'host;x-amz-content-sha256;x-amz-date';

  const canonicalQuerystring = query.split('&').sort().join('&');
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
    'x-amz-content-sha256': payloadHash,
    'Authorization': authorizationHeader
  };

  console.log('=== Testing with x-amz-content-sha256 in signed headers ===\n');
  console.log('Authorization:', authorizationHeader);
  console.log('');

  try {
    const response = await axios.get(`https://${HOST}${path}?${query}`, {
      headers,
      timeout: 10000,
      responseType: 'text'
    });

    console.log(`Status: ${response.status}`);

    if (response.data === '{"error":{"message":"Unauthorized."}}') {
      console.log('❌ Still Unauthorized');
      return false;
    } else if (response.data.startsWith('{') || response.data.startsWith('[')) {
      console.log('✅ SUCCESS! Got JSON data!');
      console.log('Response:', response.data.substring(0, 1000));

      try {
        const json = JSON.parse(response.data);
        if (Array.isArray(json)) {
          console.log(`\nArray with ${json.length} items`);
          if (json.length > 0) {
            console.log('\nFirst item:');
            console.log(JSON.stringify(json[0], null, 2));
          }
        }
      } catch (e) {
        // Already displayed above
      }

      return true;
    } else {
      console.log('Response:', response.data.substring(0, 300));
      return false;
    }

  } catch (error) {
    console.log(`❌ Error: ${error.message}`);
    if (error.response) {
      console.log(`   Status: ${error.response.status}`);
      console.log(`   Data:`, error.response.data.substring(0, 300));
    }
    return false;
  }
}

testSigV4().then(success => {
  if (success) {
    console.log('\n✅✅✅ API WORKING! ✅✅✅');
  } else {
    console.log('\n❌ Still unauthorized');
  }
  process.exit(success ? 0 : 1);
});
