const axios = require('axios');
const crypto = require('crypto');

// SQL.com.my API Configuration
const accessKeyRaw = process.env.API_ACCESS_KEY;
const secretKey = process.env.API_SECRET_KEY;
const accessKey = accessKeyRaw;
const host = process.env.API_BASE_URL?.replace('https://', '') || 'api.sql.my';
const service = process.env.API_SERVICE || 'sqlaccount';
const region = process.env.API_REGION || 'ap-southeast-5';

console.log('=== SQL API Client Initialization ===');
console.log('Access Key:', accessKey ? `${accessKey.substring(0, 20)}...` : 'UNDEFINED');
console.log('Host:', host);
console.log('Service:', service);
console.log('Region:', region);
console.log('Secret Key:', secretKey ? 'LOADED' : 'UNDEFINED');

/**
 * HMAC helper for AWS Signature Version 4
 */
function sign(key, msg) {
  return crypto.createHmac('sha256', key).update(msg).digest();
}

/**
 * Create AWS SigV4 signed headers
 */
function signRequest(method, urlObj, body = '') {
  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '');
  const dateStamp = amzDate.substring(0, 8);

  let canonicalUri = urlObj.pathname;
  if (canonicalUri.endsWith('/*')) {
    canonicalUri = canonicalUri.replace('/*', '/');
  }

  let canonicalQuerystring = '';
  if (urlObj.search) {
    const params = urlObj.search.substring(1).split('&');
    const kvPairs = params.map(p => p.split('='));
    const sorted = kvPairs.sort(([a], [b]) => a.localeCompare(b));
    canonicalQuerystring = sorted
      .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v || '')}`)
      .join('&');
  }

  const payloadHash = crypto.createHash('sha256').update(body).digest('hex');
  const canonicalHeaders = `host:${host}\nx-amz-date:${amzDate}\n`;
  const signedHeaders = 'host;x-amz-date';

  const canonicalRequest = [
    method,
    canonicalUri,
    canonicalQuerystring,
    canonicalHeaders,
    signedHeaders,
    payloadHash,
  ].join('\n');

  const algorithm = 'AWS4-HMAC-SHA256';
  const credentialScope = `${dateStamp}/${region}/${service}/aws4_request`;
  const stringToSign = [
    algorithm,
    amzDate,
    credentialScope,
    crypto.createHash('sha256').update(canonicalRequest).digest('hex'),
  ].join('\n');

  const kDate = sign('AWS4' + secretKey, dateStamp);
  const kRegion = sign(kDate, region);
  const kService = sign(kRegion, service);
  const kSigning = sign(kService, 'aws4_request');
  const signature = crypto
    .createHmac('sha256', kSigning)
    .update(stringToSign)
    .digest('hex');

  const authorizationHeader = `${algorithm} Credential=${accessKey}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;

  return {
    'x-amz-date': amzDate,
    Authorization: authorizationHeader,
    'Content-Type': 'application/json',
  };
}

/**
 * Send signed request to SQL API
 */
async function sendRequest(method, path, body = null, query = '', opts = {}) {
  try {
    const requestUrl = `https://${host}${path}${query ? '?' + query : ''}`;
    const urlObj = new URL(requestUrl);

    let canonicalPath = urlObj.pathname;
    if (canonicalPath.endsWith('/*')) {
      canonicalPath = canonicalPath.slice(0, -2) + '/';
    }
    urlObj.pathname = canonicalPath;

    const bodyString = body ? JSON.stringify(body) : '';
    const headers = signRequest(method, urlObj, bodyString);

    if (opts.headers) {
      Object.assign(headers, opts.headers);
    }

    console.log(`\n=== ${method} ${path}${query ? '?' + query : ''} ===`);
    console.log(`URL: ${requestUrl}`);

    const response = await axios({
      method,
      url: requestUrl,
      headers,
      data: body || undefined,
      responseType: opts.responseType || 'json',
      timeout: 30000
    });

    console.log(`Response Status: ${response.status}`);
    return opts.raw ? response.data : response.data;
  } catch (err) {
    if (err.response) {
      console.error('Error Response:', err.response.status, err.response.data);
    } else {
      console.error('Error:', err.message);
    }
    throw err;
  }
}

// API Methods
async function getBankBalance() {
  try {
    const salesResponse = await sendRequest('GET', '/salesinvoice', null, 'offset=0&limit=10');
    const salesData = salesResponse.data || [];
    const paymentsResponse = await sendRequest('GET', '/customerpayment', null, 'offset=0&limit=10');
    const paymentsData = paymentsResponse.data || [];

    const totalSales = salesData.reduce((sum, inv) => sum + (inv.docamt || 0), 0);
    const totalPayments = paymentsData.reduce((sum, pay) => sum + (pay.docamt || 0), 0);
    const netBalance = totalSales - totalPayments;

    return {
      totalSales,
      totalPayments,
      balance: netBalance,
      currency: 'MYR',
      lastUpdated: new Date(),
      salesCount: salesData.length,
      paymentCount: paymentsData.length
    };
  } catch (error) {
    console.error('Error fetching bank balance:', error);
    return {
      balance: 0,
      currency: 'MYR',
      lastUpdated: new Date(),
      error: error.message
    };
  }
}

async function getAccountReceivables() {
  try {
    const response = await sendRequest('GET', '/salesinvoice', null, 'offset=0&limit=50');
    const invoices = response.data || [];

    const now = new Date();
    const aging = {
      current: 0,
      days1_30: 0,
      days31_60: 0,
      days61_90: 0,
      days91_plus: 0
    };

    invoices.forEach(invoice => {
      if (invoice.docdate) {
        const docDate = new Date(invoice.docdate);
        const daysDiff = Math.floor((now - docDate) / (1000 * 60 * 60 * 24));
        const amount = parseFloat(invoice.localdocamt || invoice.docamt) || 0;

        if (daysDiff <= 30) {
          aging.current += amount;
        } else if (daysDiff <= 60) {
          aging.days1_30 += amount;
        } else if (daysDiff <= 90) {
          aging.days31_60 += amount;
        } else if (daysDiff <= 120) {
          aging.days61_90 += amount;
        } else {
          aging.days91_plus += amount;
        }
      }
    });

    const total = aging.current + aging.days1_30 + aging.days31_60 + aging.days61_90 + aging.days91_plus;
    const overdue = aging.days1_30 + aging.days31_60 + aging.days61_90 + aging.days91_plus;

    return {
      total,
      overdue,
      current: aging.current,
      aging,
      count: invoices.length,
      details: invoices
    };
  } catch (error) {
    console.error('Error fetching account receivables:', error);
    return {
      total: 0,
      overdue: 0,
      current: 0,
      aging: { current: 0, days1_30: 0, days31_60: 0, days61_90: 0, days91_plus: 0 },
      count: 0,
      error: error.message
    };
  }
}

async function getFinancialSummary() {
  try {
    const currentMonth = new Date();
    const monthStart = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1);
    const monthEnd = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 0);

    const salesResponse = await sendRequest('GET', '/salesinvoice', null, 'offset=0&limit=50');
    const salesInvoices = salesResponse.data || [];
    const purchaseResponse = await sendRequest('GET', '/purchaseinvoice', null, 'offset=0&limit=50');
    const purchaseInvoices = purchaseResponse.data || [];

    const currentMonthSales = salesInvoices.filter(inv => {
      if (inv.docdate) {
        const invDate = new Date(inv.docdate);
        return invDate >= monthStart && invDate < monthEnd;
      }
      return false;
    });

    const currentMonthPurchases = purchaseInvoices.filter(inv => {
      if (inv.docdate) {
        const invDate = new Date(inv.docdate);
        return invDate >= monthStart && invDate < monthEnd;
      }
      return false;
    });

    const revenue = currentMonthSales.reduce((sum, inv) => sum + (inv.docamt || 0), 0);
    const expenses = currentMonthPurchases.reduce((sum, inv) => sum + (inv.docamt || 0), 0);

    return {
      revenue,
      expenses,
      profit: revenue - expenses,
      period: 'current_month',
      previousRevenue: 0,
      salesData: currentMonthSales,
      purchaseData: currentMonthPurchases
    };
  } catch (error) {
    console.error('Error fetching financial summary:', error);
    return {
      revenue: 0,
      expenses: 0,
      profit: 0,
      period: 'current_month',
      previousRevenue: 0,
      error: error.message
    };
  }
}

async function getSalesInvoices(offset = 0, limit = 100) {
  return await sendRequest('GET', '/salesinvoice', null, `offset=${offset}&limit=${limit}`);
}

async function getPurchaseInvoices(offset = 0, limit = 50) {
  return await sendRequest('GET', '/purchaseinvoice', null, `offset=${offset}&limit=${limit}`);
}

async function getCustomers(offset = 0, limit = 50) {
  return await sendRequest('GET', '/customer', null, `offset=${offset}&limit=${limit}`);
}

async function getStockItems(offset = 0, limit = 50) {
  return await sendRequest('GET', '/stockitem', null, `offset=${offset}&limit=${limit}`);
}

async function getJournalEntries(offset = 0, limit = 50) {
  return await sendRequest('GET', '/journalentry', null, `offset=${offset}&limit=${limit}`);
}

async function getPaymentVouchers(offset = 0, limit = 20) {
  return await sendRequest('GET', '/paymentvoucher', null, `offset=${offset}&limit=${limit}`);
}

async function getOfficialReceipts(offset = 0, limit = 20) {
  return await sendRequest('GET', '/officialreceipt', null, `offset=${offset}&limit=${limit}`);
}

async function getCustomerPayments(offset = 0, limit = 10) {
  return await sendRequest('GET', '/customerpayment', null, `offset=${offset}&limit=${limit}`);
}

async function getSalesQuotations(offset = 0, limit = 50) {
  return await sendRequest('GET', '/salesquotation', null, `offset=${offset}&limit=${limit}`);
}

async function getDeliveryOrders(offset = 0, limit = 20) {
  return await sendRequest('GET', '/deliveryorder', null, `offset=${offset}&limit=${limit}`);
}

async function getPurchaseOrders(offset = 0, limit = 20) {
  return await sendRequest('GET', '/purchaseorder', null, `offset=${offset}&limit=${limit}`);
}

async function getSuppliers(offset = 0, limit = 50) {
  return await sendRequest('GET', '/supplier', null, `offset=${offset}&limit=${limit}`);
}

async function getSalesOrders(offset = 0, limit = 20) {
  return await sendRequest('GET', '/salesorder', null, `offset=${offset}&limit=${limit}`);
}

async function getVersion() {
  return await sendRequest('GET', '/version');
}

module.exports = {
  getBankBalance,
  getAccountReceivables,
  getFinancialSummary,
  getSalesInvoices,
  getPurchaseInvoices,
  getCustomers,
  getStockItems,
  getJournalEntries,
  getPaymentVouchers,
  getOfficialReceipts,
  getCustomerPayments,
  getSalesQuotations,
  getDeliveryOrders,
  getPurchaseOrders,
  getSuppliers,
  getSalesOrders,
  getVersion
};
