#!/usr/bin/env node
/**
 * API Monitor - Continuously check if SQL.com.my API is accessible
 * Run this to monitor when the API comes back online
 */

import axios from 'axios';
import crypto from 'crypto';

const ACCESS_KEY = '53638dc6c7b9ca1c643df5233680c327';
const SECRET_KEY = 'a8d10a36bcfe3d33d9d6bb2ffb0daa9ce3712e10188b845a505fb67081355ce04';
const REGION = 'ap-southeast-5';
const SERVICE = 'sqlaccount';

function sign(key, msg) {
  return crypto.createHmac('sha256', key).update(msg).digest();
}

async function checkAPI() {
  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '');
  const dateStamp = amzDate.substring(0, 8);

  const host = 'api.sql.my';
  const path = '/agent';
  const method = 'GET';

  const canonicalHeaders = `host:${host}\nx-amz-date:${amzDate}\n`;
  const signedHeaders = 'host;x-amz-date';
  const payloadHash = crypto.createHash('sha256').update('').digest('hex');

  const canonicalRequest = [method, path, '', canonicalHeaders, signedHeaders, payloadHash].join('\n');
  const algorithm = 'AWS4-HMAC-SHA256';
  const credentialScope = `${dateStamp}/${REGION}/${SERVICE}/aws4_request`;
  const stringToSign = [algorithm, amzDate, credentialScope, crypto.createHash('sha256').update(canonicalRequest).digest('hex')].join('\n');

  const kDate = sign('AWS4' + SECRET_KEY, dateStamp);
  const kRegion = sign(kDate, REGION);
  const kService = sign(kRegion, SERVICE);
  const kSigning = sign(kService, 'aws4_request');
  const signature = crypto.createHmac('sha256', kSigning).update(stringToSign).digest('hex');

  const authorizationHeader = `${algorithm} Credential=${ACCESS_KEY}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;

  const headers = {
    'Authorization': authorizationHeader,
    'X-Amz-Date': amzDate
  };

  try {
    const response = await axios({
      method,
      url: `https://${host}${path}`,
      headers,
      timeout: 10000
    });

    return {
      success: true,
      status: response.status,
      data: response.data,
      timestamp: new Date().toISOString()
    };

  } catch (error) {
    return {
      success: false,
      status: error.response?.status,
      error: error.message,
      timestamp: new Date().toISOString()
    };
  }
}

async function monitor() {
  console.log('===========================================');
  console.log('SQL.com.my API Monitor');
  console.log('Press Ctrl+C to stop');
  console.log('===========================================\n');

  let attempts = 0;
  const startTime = Date.now();

  while (true) {
    attempts++;
    const elapsed = Math.floor((Date.now() - startTime) / 1000);

    process.stdout.write(`\r[${elapsed}s] Attempt #${attempts}: Checking API... `);

    const result = await checkAPI();

    if (result.success) {
      console.log('\n\n✅✅✅ API IS ONLINE! ✅✅✅');
      console.log(`Status: ${result.status}`);
      console.log(`Data: ${result.data.data.length} agents retrieved`);
      console.log(`Timestamp: ${result.timestamp}`);
      console.log('\n🚀 Dashboard will now work!');
      console.log('Open: http://localhost:3000\n');
      break;
    } else {
      const status = result.status || 'UNKNOWN';
      const error = result.error || 'Connection failed';
      process.stdout.write(`❌ ${status} - ${error.padEnd(40)} `);

      if (attempts % 10 === 0) {
        console.log(`\n[${new Date().toLocaleTimeString()}] Still waiting... (${attempts} attempts)`);
      }
    }

    // Wait 10 seconds between checks
    await new Promise(resolve => setTimeout(resolve, 10000));
  }

  process.exit(0);
}

monitor();
