import dotenv from 'dotenv';
import https from 'https';

dotenv.config();

const accessKey = process.env.API_ACCESS_KEY;
const secretKey = process.env.API_SECRET_KEY;

const host = accessKey.split('/')[0].replace('sql.my/ACCOUNTAPI', 'sql.my');

console.log('Testing Simple Authentication Methods');
console.log('Access Key:', accessKey);
console.log('Secret Key:', secretKey.substring(0, 20) + '...');
console.log('Host:', host);

const tests = [
  {
    name: 'x-api-key + x-secret',
    headers: {
      'x-api-key': accessKey,
      'x-api-secret': secretKey
    }
  },
  {
    name: 'x-access-key + x-secret-key',
    headers: {
      'x-access-key': accessKey,
      'x-secret-key': secretKey
    }
  },
  {
    name: 'apikey + apisecret',
    headers: {
      'apikey': accessKey,
      'apisecret': secretKey
    }
  },
  {
    name: 'Authorization Basic (base64)',
    headers: {
      'Authorization': 'Basic ' + Buffer.from(accessKey + ':' + secretKey).toString('base64')
    }
  },
  {
    name: 'Authorization Bearer (secret)',
    headers: {
      'Authorization': 'Bearer ' + secretKey
    }
  },
  {
    name: 'Authorization Bearer (access key)',
    headers: {
      'Authorization': 'Bearer ' + accessKey
    }
  },
];

async function testAuth(name, headers) {
  return new Promise((resolve) => {
    console.log(`\n--- Testing: ${name} ---`);

    const options = {
      hostname: host,
      port: 443,
      path: '/ACCOUNTAPI/salesinvoice?offset=0&limit=10',
      method: 'GET',
      headers: {
        'User-Agent': 'curl/8.7.1',
        'Accept': '*/*',
        ...headers
      },
      timeout: 10000
    };

    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => {
        const isJson = data.startsWith('{') || data.startsWith('[');
        const isSuccess = res.statusCode === 200 && isJson;

        console.log(`Status: ${res.statusCode}`);
        console.log(`Content-Type: ${res.headers['content-type']}`);
        if (isSuccess) {
          console.log('✅ SUCCESS - Got JSON response!');
          console.log(`Data (first 500 chars): ${data.substring(0, 500)}`);
        } else {
          console.log(`Response (first 200 chars): ${data.substring(0, 200)}`);
        }
        resolve({ name, status: res.statusCode, success: isSuccess });
      });
    });

    req.on('error', (e) => {
      console.log(`❌ Error: ${e.message}`);
      resolve({ name, error: e.message, success: false });
    });

    req.on('timeout', () => {
      req.destroy();
      console.log('❌ Timeout');
      resolve({ name, error: 'timeout', success: false });
    });

    req.end();
  });
}

async function runTests() {
  console.log('\n========================================');
  console.log('Testing Simple Authentication Methods');
  console.log('========================================\n');

  for (const test of tests) {
    await testAuth(test.name, test.headers);
    await new Promise(resolve => setTimeout(resolve, 1000));
  }

  console.log('\n========================================');
  console.log('Tests completed');
  console.log('========================================\n');
}

runTests();
