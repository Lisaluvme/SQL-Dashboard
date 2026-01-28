#!/usr/bin/env node
/**
 * Continuous API Monitor
 * Keeps testing the API and reports when it comes back online
 */

import crypto from 'crypto';
import https from 'https';

const accessKey = '53638dc6c7b9ca1c643df5233680c327';
const secretKey = 'a8d10a36bcfe3d33d9d6bb2ffb0daa9ce3712e10188b845a505fb67081355ce04';
const service = 'sqlaccount';
const region = 'ap-southeast-5';

const hosts = [
  { host: 'api.sql.my', name: 'Primary API' },
  { host: 'www.sql.my', name: 'WWW API' }
];

function signRequest(host, method, path) {
  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '');
  const dateStamp = amzDate.substring(0, 8);

  const urlPath = path.split('?')[0];

  const canonicalHeaders = `host:${host}\nx-amz-date:${amzDate}\n`;
  const signedHeaders = 'host;x-amz-date';
  const payloadHash = crypto.createHash('sha256').update('').digest('hex');

  const canonicalRequest = [
    method,
    urlPath,
    '',
    canonicalHeaders,
    signedHeaders,
    payloadHash
  ].join('\n');

  const algorithm = 'AWS4-HMAC-SHA256';
  const credentialScope = `${dateStamp}/${region}/${service}/aws4_request`;
  const stringToSign = [
    algorithm,
    amzDate,
    credentialScope,
    crypto.createHash('sha256').update(canonicalRequest).digest('hex')
  ].join('\n');

  function sign(key, msg) {
    return crypto.createHmac('sha256', key).update(msg).digest();
  }

  const kDate = sign('AWS4' + secretKey, dateStamp);
  const kRegion = sign(kDate, region);
  const kServiceFinal = sign(kRegion, service);
  const kSigning = sign(kServiceFinal, 'aws4_request');
  const signature = crypto.createHmac('sha256', kSigning).update(stringToSign).digest('hex');

  return {
    'x-amz-date': amzDate,
    'x-amz-content-sha256': payloadHash,
    'Authorization': `${algorithm} Credential=${accessKey}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`
  };
}

async function testHost(hostObj) {
  return new Promise((resolve) => {
    const headers = signRequest(hostObj.host, 'GET', '/agent');

    const options = {
      hostname: hostObj.host,
      port: 443,
      path: '/agent',
      method: 'GET',
      headers,
      timeout: 5000
    };

    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => {
        resolve({
          host: hostObj.host,
          name: hostObj.name,
          status: res.statusCode,
          success: res.statusCode === 200 || res.statusCode === 201,
          data: data.substring(0, 100)
        });
      });
    });

    req.on('error', (error) => {
      resolve({
        host: hostObj.host,
        name: hostObj.name,
        status: 'ERROR',
        success: false,
        error: error.message
      });
    });

    req.on('timeout', () => {
      req.destroy();
      resolve({
        host: hostObj.host,
        name: hostObj.name,
        status: 'TIMEOUT',
        success: false,
        error: 'Request timeout'
      });
    });

    req.end();
  });
}

async function monitor() {
  let attempt = 1;
  const maxAttempts = 100; // Run for ~50 minutes (30 second intervals)

  console.log('='.repeat(80));
  console.log('SQL ACCOUNT API MONITOR');
  console.log('='.repeat(80));
  console.log('Testing every 30 seconds...');
  console.log('Press Ctrl+C to stop\n');

  while (attempt <= maxAttempts) {
    const timestamp = new Date().toLocaleString();

    console.log(`\n[${timestamp}] Attempt ${attempt}/${maxAttempts}`);
    console.log('-'.repeat(80));

    for (const hostObj of hosts) {
      const result = await testHost(hostObj);

      if (result.success) {
        console.log(`\n✅ ${result.name} (${result.host}) - ONLINE!`);
        console.log(`Status: ${result.status}`);
        console.log('Data:', result.data);

        console.log('\n' + '='.repeat(80));
        console.log('🎉 API IS BACK ONLINE!');
        console.log('='.repeat(80));
        console.log(`Working Host: ${result.host}`);
        console.log(`Update your .env file:`);
        console.log(`API_BASE_URL=https://${result.host}`);
        console.log('='.repeat(80));

        // Update the .env file
        const fs = await import('fs');
        let envContent = fs.readFileSync('.env', 'utf-8');
        envContent = envContent.replace(
          /API_BASE_URL=.*/,
          `API_BASE_URL=https://${result.host}`
        );
        fs.writeFileSync('.env', envContent);
        console.log('\n✅ .env file has been updated!');
        console.log('✅ Your dashboard should now work!');

        return;
      } else if (result.status === 502) {
        console.log(`⚠️  ${result.name} (${result.host}) - MAINTENANCE (502)`);
      } else if (result.status === 'TIMEOUT') {
        console.log(`⏱️  ${result.name} (${result.host}) - TIMEOUT`);
      } else if (result.status === 'ERROR') {
        console.log(`❌ ${result.name} (${result.host}) - ERROR`);
      } else {
        console.log(`❌ ${result.name} (${result.host}) - ${result.status}`);
      }
    }

    attempt++;

    if (attempt <= maxAttempts) {
      console.log(`\nWaiting 30 seconds...`);
      await new Promise(resolve => setTimeout(resolve, 30000));
    }
  }

  console.log('\n' + '='.repeat(80));
  console.log('Maximum attempts reached. API still appears to be down.');
  console.log('='.repeat(80));
}

monitor().catch(console.error);
