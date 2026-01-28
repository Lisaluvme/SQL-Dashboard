import axios from 'axios';
import crypto from 'crypto';
import dotenv from 'dotenv';

dotenv.config();

const ACCESS_KEY = process.env.API_ACCESS_KEY;
const SECRET_KEY = process.env.API_SECRET_KEY;
const HOST = ACCESS_KEY.split('/')[0];

console.log('=== Testing Alternative Authentication Methods ===\n');
console.log(`Host: ${HOST}`);

// Method 1: Simple HMAC-SHA256 signature
async function testHMAC() {
  console.log('\n--- Method 1: HMAC-SHA256 Signature ---');

  const path = '/salesinvoice';
  const query = 'offset=0&limit=10';
  const timestamp = Date.now().toString();

  // Create signature from: path + query + timestamp
  const message = path + query + timestamp;
  const signature = crypto.createHmac('sha256', SECRET_KEY).update(message).digest('hex');

  const headers = {
    'X-API-Key': ACCESS_KEY,
    'X-Signature': signature,
    'X-Timestamp': timestamp
  };

  try {
    const response = await axios.get(`https://${HOST}${path}?${query}`, { headers });
    console.log(`✅ Status: ${response.status}`);
    if (typeof response.data === 'object') {
      console.log(`Got JSON data!`);
      console.log(`Sample:`, JSON.stringify(response.data).substring(0, 300));
    }
    return true;
  } catch (error) {
    console.log(`❌ Status: ${error.response?.status || 'ERR'}`);
    return false;
  }
}

// Method 2: JWT-like token
async function testJWT() {
  console.log('\n--- Method 2: JWT-like Token ---');

  const path = '/salesinvoice';
  const query = 'offset=0&limit=10';

  // Create a simple token: base64(accessKey:timestamp:signature)
  const timestamp = Date.now().toString();
  const signature = crypto.createHmac('sha256', SECRET_KEY).update(ACCESS_KEY + timestamp).digest('hex');
  const token = Buffer.from(`${ACCESS_KEY}:${timestamp}:${signature}`).toString('base64');

  const headers = {
    'Authorization': `Bearer ${token}`
  };

  try {
    const response = await axios.get(`https://${HOST}${path}?${query}`, { headers });
    console.log(`✅ Status: ${response.status}`);
    if (typeof response.data === 'object') {
      console.log(`Got JSON data!`);
      console.log(`Sample:`, JSON.stringify(response.data).substring(0, 300));
    }
    return true;
  } catch (error) {
    console.log(`❌ Status: ${error.response?.status || 'ERR'}`);
    return false;
  }
}

// Method 3: API Key in header with simple signature
async function testSimpleAPIKey() {
  console.log('\n--- Method 3: API Key with Simple Signature ---');

  const path = '/salesinvoice';
  const query = 'offset=0&limit=10';

  // Extract just the numeric part for the key
  const apiKey = ACCESS_KEY.split('.')[0];
  const signature = crypto.createHmac('sha256', SECRET_KEY).update(path).digest('hex');

  const headers = {
    'x-api-key': apiKey,
    'x-api-signature': signature
  };

  try {
    const response = await axios.get(`https://${HOST}${path}?${query}`, { headers });
    console.log(`✅ Status: ${response.status}`);
    if (typeof response.data === 'object') {
      console.log(`Got JSON data!`);
      console.log(`Sample:`, JSON.stringify(response.data).substring(0, 300));
    }
    return true;
  } catch (error) {
    console.log(`❌ Status: ${error.response?.status || 'ERR'}`);
    return false;
  }
}

// Method 4: Custom SQL Account signature format
async function testSQLAccountFormat() {
  console.log('\n--- Method 4: SQL Account Custom Format ---');

  const path = '/salesinvoice';
  const query = 'offset=0&limit=10';
  const timestamp = new Date().toISOString();

  // SQL Account might use: HMAC(AccessKey + SecretKey + Timestamp + Path)
  const apiKey = ACCESS_KEY.split('.')[0];
  const signatureString = `${ACCESS_KEY}${SECRET_KEY}${timestamp}${path}`;
  const signature = crypto.createHmac('sha256', SECRET_KEY).update(signatureString).digest('hex');

  const headers = {
    'X-SQL-Account-Key': ACCESS_KEY,
    'X-SQL-Signature': signature,
    'X-SQL-Timestamp': timestamp
  };

  try {
    const response = await axios.get(`https://${HOST}${path}?${query}`, { headers });
    console.log(`✅ Status: ${response.status}`);
    if (typeof response.data === 'object') {
      console.log(`Got JSON data!`);
      console.log(`Sample:`, JSON.stringify(response.data).substring(0, 300));
    }
    return true;
  } catch (error) {
    console.log(`❌ Status: ${error.response?.status || 'ERR'}`);
    return false;
  }
}

// Method 5: Try with full access key as bearer token
async function testFullKeyBearer() {
  console.log('\n--- Method 5: Full Access Key as Bearer ---');

  const path = '/salesinvoice';
  const query = 'offset=0&limit=10';

  const headers = {
    'Authorization': `Bearer ${ACCESS_KEY}`
  };

  try {
    const response = await axios.get(`https://${HOST}${path}?${query}`, { headers });
    console.log(`✅ Status: ${response.status}`);
    if (typeof response.data === 'object') {
      console.log(`Got JSON data!`);
      console.log(`Sample:`, JSON.stringify(response.data).substring(0, 300));
    }
    return true;
  } catch (error) {
    console.log(`❌ Status: ${error.response?.status || 'ERR'}`);
    return false;
  }
}

async function runTests() {
  await testHMAC();
  await testJWT();
  await testSimpleAPIKey();
  await testSQLAccountFormat();
  await testFullKeyBearer();

  console.log('\n========================================');
  console.log('All tests completed');
  console.log('========================================\n');

  process.exit(0);
}

runTests();
