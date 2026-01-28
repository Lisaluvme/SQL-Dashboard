import axios from 'axios';
import crypto from 'crypto';
import dotenv from 'dotenv';

// Load environment variables at module level
dotenv.config();

// SQL.com.my API Configuration - Based on official documentation
// https://wiki.sql.com.my/wiki/Restful_API
const accessKeyRaw = process.env.API_ACCESS_KEY;
const secretKey = process.env.API_SECRET_KEY;

// IMPORTANT: Use the FULL access key including domain/suffix for credential
// Format: 53638dc6c7b9ca1c643df5233680c327.sql.my/ACCOUNTAPI
// But for the host, use api.sql.my gateway endpoint
const accessKey = accessKeyRaw; // Full key: 53638dc6c7b9ca1c643df5233680c327.sql.my/ACCOUNTAPI
const host = process.env.API_BASE_URL?.replace('https://', '') || 'api.sql.my';

// Configuration from SQL.com.my documentation
const service = process.env.API_SERVICE || 'sqlaccount';
const region = process.env.API_REGION || 'ap-southeast-5';

// Debug: Log credential loading
console.log('=== SQL API Client Initialization ===');
console.log('Access Key:', accessKey ? `${accessKey.substring(0, 20)}...` : 'UNDEFINED');
console.log('Host:', host);
console.log('Service:', service);
console.log('Region:', region);
console.log('Secret Key:', secretKey ? 'LOADED' : 'UNDEFINED');
console.log('====================================\n');

/**
 * HMAC helper for AWS Signature Version 4
 */
function sign(key, msg) {
  return crypto.createHmac('sha256', key).update(msg).digest();
}

/**
 * Create AWS SigV4 signed headers following SQL.com.my API documentation
 */
function signRequest(method, urlObj, body = '') {
  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '');
  const dateStamp = amzDate.substring(0, 8);

  // Canonical URI adjustment - handle /* for detail requests
  let canonicalUri = urlObj.pathname;
  if (canonicalUri.endsWith('/*')) {
    canonicalUri = canonicalUri.replace('/*', '/');
  }

  // Canonical query string (AWS requires sorted by key)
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

  // Derive signing key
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
 * Base client to send signed requests to SQL.com.my API
 */
async function sendRequest(method, path, body = null, query = '', opts = {}) {
  try {
    // Build request URL - Uses api.sql.my gateway endpoint
    // Path is like /salesinvoice, /customer, etc.
    const requestUrl = `https://${host}${path}${query ? '?' + query : ''}`;
    const urlObj = new URL(requestUrl);

    // For signing, strip of trailing "/*"
    let canonicalPath = urlObj.pathname;
    if (canonicalPath.endsWith('/*')) {
      canonicalPath = canonicalPath.slice(0, -2) + '/';
    }
    urlObj.pathname = canonicalPath;

    // Prepare request body
    const bodyString = body ? JSON.stringify(body) : '';
    const headers = signRequest(method, urlObj, bodyString);

    if (opts.headers) {
      Object.assign(headers, opts.headers);
    }

    console.log(`\n=== ${method} ${path}${query ? '?' + query : ''} ===`);
    console.log(`URL: ${requestUrl}`);
    console.log(`Host: ${host}`);

    // Perform request
    const response = await axios({
      method,
      url: requestUrl,
      headers,
      data: body || undefined,
      responseType: opts.responseType || 'json',
      httpsAgent: false,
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

/**
 * SQL Accounting API Client
 * Implements all major endpoints from SQL.com.my API documentation
 * https://wiki.sql.com.my/wiki/Restful_API
 */
class SQLAccountingAPI {
  constructor() {
    this.baseUrl = `https://${host}`;
  }

  /**
   * Get sales invoice list with pagination
   * Endpoint: GET /salesinvoice
   */
  async getSalesInvoices(offset = 0, limit = 50) {
    const path = '/salesinvoice';
    const query = `offset=${offset}&limit=${limit}`;
    console.log(`Fetching sales invoices (offset=${offset}, limit=${limit})`);
    return await sendRequest('GET', path, null, query);
  }

  /**
   * Get a single sales invoice by docno (master + detail)
   * Endpoint: GET /salesinvoice/*?docno={docno}
   */
  async getSalesInvoice(docno) {
    const path = '/salesinvoice';
    const query = `docno=${encodeURIComponent(docno)}`;
    console.log(`Fetching sales invoice ${docno}`);
    return await sendRequest('GET', path, null, query);
  }

  /**
   * Get sales invoice with full details using /*? (master + detail)
   * Endpoint: GET /salesinvoice/*?docno={docno}
   */
  async getSalesInvoiceDetail(docno) {
    const path = '/salesinvoice/*';
    const query = `docno=${encodeURIComponent(docno)}`;
    console.log(`Fetching sales invoice details for ${docno}`);
    return await sendRequest('GET', path, null, query);
  }

  /**
   * Create a new sales invoice
   * Endpoint: POST /salesinvoice
   */
  async createSalesInvoice(payload) {
    const path = '/salesinvoice';
    console.log('Creating sales invoice');
    return await sendRequest('POST', path, payload);
  }

  /**
   * Update an existing sales invoice (requires updatecount)
   * Endpoint: PUT /salesinvoice/{dockey}
   */
  async updateSalesInvoice(dockey, payload) {
    const path = `/salesinvoice/${dockey}`;

    // Fetch existing record to get updatecount
    const existing = await sendRequest('GET', '/salesinvoice', null, `dockey=${dockey}`);
    const updatecount = existing.data?.updatecount || 0;

    // Merge updatecount into payload
    const finalPayload = { ...payload, updatecount: updatecount + 1 };

    console.log(`Updating sales invoice dockey=${dockey} (updatecount: ${updatecount} -> ${updatecount + 1})`);
    return await sendRequest('PUT', path, finalPayload);
  }

  /**
   * Delete a sales invoice
   * Endpoint: DELETE /salesinvoice/{dockey}
   */
  async deleteSalesInvoice(dockey) {
    const path = `/salesinvoice/${dockey}`;
    console.log(`Deleting sales invoice dockey=${dockey}`);
    return await sendRequest('DELETE', path);
  }

  /**
   * Get sales invoice as PDF
   * Endpoint: GET /salesinvoice/{dockey} with Content-Type: application/pdf;template={name}
   */
  async getSalesInvoicePDF(dockey, reportName = 'Sales Invoice 8 (SST 1)') {
    const path = `/salesinvoice/${dockey}`;
    console.log(`Generating PDF for sales invoice dockey=${dockey}`);

    const pdfData = await sendRequest('GET', path, null, '', {
      headers: { 'Content-Type': `application/pdf;template=${reportName}` },
      responseType: 'arraybuffer',
      raw: true,
    });

    return pdfData;
  }

  /**
   * Get purchase invoice list with pagination
   * Endpoint: GET /purchaseinvoice
   */
  async getPurchaseInvoices(offset = 0, limit = 50) {
    const path = '/purchaseinvoice';
    const query = `offset=${offset}&limit=${limit}`;
    console.log(`Fetching purchase invoices (offset=${offset}, limit=${limit})`);
    return await sendRequest('GET', path, null, query);
  }

  /**
   * Get a single purchase invoice by docno
   * Endpoint: GET /purchaseinvoice/*?docno={docno}&code={code}
   */
  async getPurchaseInvoice(docno, code) {
    const path = '/purchaseinvoice/*';
    const query = `docno=${encodeURIComponent(docno)}&code=${encodeURIComponent(code)}`;
    console.log(`Fetching purchase invoice ${docno}`);
    return await sendRequest('GET', path, null, query);
  }

  /**
   * Create a new purchase invoice
   * Endpoint: POST /purchaseinvoice
   */
  async createPurchaseInvoice(payload) {
    const path = '/purchaseinvoice';
    console.log('Creating purchase invoice');
    return await sendRequest('POST', path, payload);
  }

  /**
   * Update an existing purchase invoice
   * Endpoint: PUT /purchaseinvoice/{dockey}
   */
  async updatePurchaseInvoice(dockey, payload) {
    const path = `/purchaseinvoice/${dockey}`;

    const existing = await sendRequest('GET', '/purchaseinvoice', null, `dockey=${dockey}`);
    const updatecount = existing.data?.updatecount || 0;
    const finalPayload = { ...payload, updatecount: updatecount + 1 };

    console.log(`Updating purchase invoice dockey=${dockey}`);
    return await sendRequest('PUT', path, finalPayload);
  }

  /**
   * Delete a purchase invoice
   * Endpoint: DELETE /purchaseinvoice/{dockey}
   */
  async deletePurchaseInvoice(dockey) {
    const path = `/purchaseinvoice/${dockey}`;
    console.log(`Deleting purchase invoice dockey=${dockey}`);
    return await sendRequest('DELETE', path);
  }

  /**
   * Get purchase invoice as PDF
   * Endpoint: GET /purchaseinvoice/{dockey} with Content-Type: application/pdf;template={name}
   */
  async getPurchaseInvoicePDF(dockey, reportName = 'Purchase Invoice 8 (SST 1)') {
    const path = `/purchaseinvoice/${dockey}`;
    console.log('Generating PDF for purchase invoice');

    return await sendRequest('GET', path, null, '', {
      headers: { 'Content-Type': `application/pdf;template=${reportName}` },
      responseType: 'arraybuffer',
      raw: true,
    });
  }

  /**
   * Get customer list with pagination
   * Endpoint: GET /customer
   */
  async getCustomers(offset = 0, limit = 50) {
    const path = '/customer';
    const query = `offset=${offset}&limit=${limit}`;
    console.log(`Fetching customers (offset=${offset}, limit=${limit})`);
    return await sendRequest('GET', path, null, query);
  }

  /**
   * Get a single customer by code
   * Endpoint: GET /customer?code={code}
   */
  async getCustomer(code) {
    const path = '/customer';
    const query = `code=${encodeURIComponent(code)}`;
    console.log(`Fetching customer ${code}`);
    return await sendRequest('GET', path, null, query);
  }

  /**
   * Create a new customer
   * Endpoint: POST /customer
   */
  async createCustomer(payload) {
    const path = '/customer';
    console.log('Creating customer');
    return await sendRequest('POST', path, payload);
  }

  /**
   * Update an existing customer
   * Endpoint: PUT /customer/{code}
   */
  async updateCustomer(code, payload) {
    const path = `/customer/${encodeURIComponent(code)}`;
    console.log(`Updating customer ${code}`);
    return await sendRequest('PUT', path, payload);
  }

  /**
   * Delete a customer
   * Endpoint: DELETE /customer/{code}
   */
  async deleteCustomer(code) {
    const path = `/customer/${encodeURIComponent(code)}`;
    console.log(`Deleting customer ${code}`);
    return await sendRequest('DELETE', path);
  }

  /**
   * Get agent list with pagination
   * Endpoint: GET /agent
   */
  async getAgents(offset = 0, limit = 50) {
    const path = '/agent';
    const query = `offset=${offset}&limit=${limit}`;
    console.log(`Fetching agents (offset=${offset}, limit=${limit})`);
    return await sendRequest('GET', path, null, query);
  }

  /**
   * Get a single agent by code
   * Endpoint: GET /agent?code={code}
   */
  async getAgent(code) {
    const path = '/agent';
    const query = `code=${encodeURIComponent(code)}`;
    console.log(`Fetching agent ${code}`);
    return await sendRequest('GET', path, null, query);
  }

  /**
   * Create a new agent
   * Endpoint: POST /agent
   */
  async createAgent(payload) {
    const path = '/agent';
    console.log('Creating agent');
    return await sendRequest('POST', path, payload);
  }

  /**
   * Update an existing agent
   * Endpoint: PUT /agent/{code}
   */
  async updateAgent(code, payload) {
    const path = `/agent/${encodeURIComponent(code)}`;
    console.log(`Updating agent ${code}`);
    return await sendRequest('PUT', path, payload);
  }

  /**
   * Delete an agent
   * Endpoint: DELETE /agent/{code}
   */
  async deleteAgent(code) {
    const path = `/agent/${encodeURIComponent(code)}`;
    console.log(`Deleting agent ${code}`);
    return await sendRequest('DELETE', path);
  }

  /**
   * Get stock item list with pagination
   * Endpoint: GET /stockitem
   */
  async getStockItems(offset = 0, limit = 50) {
    const path = '/stockitem';
    const query = `offset=${offset}&limit=${limit}`;
    console.log(`Fetching stock items (offset=${offset}, limit=${limit})`);
    return await sendRequest('GET', path, null, query);
  }

  /**
   * Get a single stock item by code
   * Endpoint: GET /stockitem/*?code={code}
   */
  async getStockItem(code) {
    const path = '/stockitem/*';
    const query = `code=${encodeURIComponent(code)}`;
    console.log(`Fetching stock item ${code}`);
    return await sendRequest('GET', path, null, query);
  }

  /**
   * Create a new stock item
   * Endpoint: POST /stockitem
   */
  async createStockItem(payload) {
    const path = '/stockitem';
    console.log('Creating stock item');
    return await sendRequest('POST', path, payload);
  }

  /**
   * Update an existing stock item
   * Endpoint: PUT /stockitem/{dockey}
   */
  async updateStockItem(dockey, payload) {
    const path = `/stockitem/${dockey}`;
    console.log(`Updating stock item dockey=${dockey}`);
    return await sendRequest('PUT', path, payload);
  }

  /**
   * Delete a stock item
   * Endpoint: DELETE /stockitem/{dockey}
   */
  async deleteStockItem(dockey) {
    const path = `/stockitem/${dockey}`;
    console.log(`Deleting stock item dockey=${dockey}`);
    return await sendRequest('DELETE', path);
  }

  /**
   * Get journal entry list with pagination
   * Endpoint: GET /journalentry
   */
  async getJournalEntries(offset = 0, limit = 50) {
    const path = '/journalentry';
    const query = `offset=${offset}&limit=${limit}`;
    console.log(`Fetching journal entries (offset=${offset}, limit=${limit})`);
    return await sendRequest('GET', path, null, query);
  }

  /**
   * Get a single journal entry by docno
   * Endpoint: GET /journalentry/*?docno={docno}
   */
  async getJournalEntry(docno) {
    const path = '/journalentry/*';
    const query = `docno=${encodeURIComponent(docno)}`;
    console.log(`Fetching journal entry ${docno}`);
    return await sendRequest('GET', path, null, query);
  }

  /**
   * Create a new journal entry
   * Endpoint: POST /journalentry
   */
  async createJournalEntry(payload) {
    const path = '/journalentry';
    console.log('Creating journal entry');
    return await sendRequest('POST', path, payload);
  }

  /**
   * Update an existing journal entry
   * Endpoint: PUT /journalentry/{dockey}
   */
  async updateJournalEntry(dockey, payload) {
    const path = `/journalentry/${dockey}`;

    const existing = await sendRequest('GET', '/journalentry', null, `dockey=${dockey}`);
    const updatecount = existing.data?.updatecount || 0;
    const finalPayload = { ...payload, updatecount: updatecount + 1 };

    console.log(`Updating journal entry dockey=${dockey}`);
    return await sendRequest('PUT', path, finalPayload);
  }

  /**
   * Delete a journal entry
   * Endpoint: DELETE /journalentry/{dockey}
   */
  async deleteJournalEntry(dockey) {
    const path = `/journalentry/${dockey}`;
    console.log(`Deleting journal entry dockey=${dockey}`);
    return await sendRequest('DELETE', path);
  }

  /**
   * Get payment voucher list with pagination
   * Endpoint: GET /paymentvoucher
   */
  async getPaymentVouchers(offset = 0, limit = 50) {
    const path = '/paymentvoucher';
    const query = `offset=${offset}&limit=${limit}`;
    console.log(`Fetching payment vouchers (offset=${offset}, limit=${limit})`);
    return await sendRequest('GET', path, null, query);
  }

  /**
   * Get a single payment voucher by docno
   * Endpoint: GET /paymentvoucher/*?docno={docno}
   */
  async getPaymentVoucher(docno) {
    const path = '/paymentvoucher/*';
    const query = `docno=${encodeURIComponent(docno)}`;
    console.log(`Fetching payment voucher ${docno}`);
    return await sendRequest('GET', path, null, query);
  }

  /**
   * Create a new payment voucher
   * Endpoint: POST /paymentvoucher
   */
  async createPaymentVoucher(payload) {
    const path = '/paymentvoucher';
    console.log('Creating payment voucher');
    return await sendRequest('POST', path, payload);
  }

  /**
   * Update an existing payment voucher
   * Endpoint: PUT /paymentvoucher/{dockey}
   */
  async updatePaymentVoucher(dockey, payload) {
    const path = `/paymentvoucher/${dockey}`;

    const existing = await sendRequest('GET', '/paymentvoucher', null, `dockey=${dockey}`);
    const updatecount = existing.data?.updatecount || 0;
    const finalPayload = { ...payload, updatecount: updatecount + 1 };

    console.log(`Updating payment voucher dockey=${dockey}`);
    return await sendRequest('PUT', path, finalPayload);
  }

  /**
   * Delete a payment voucher
   * Endpoint: DELETE /paymentvoucher/{dockey}
   */
  async deletePaymentVoucher(dockey) {
    const path = `/paymentvoucher/${dockey}`;
    console.log(`Deleting payment voucher dockey=${dockey}`);
    return await sendRequest('DELETE', path);
  }

  /**
   * Get official receipt list with pagination
   * Endpoint: GET /officialreceipt
   */
  async getOfficialReceipts(offset = 0, limit = 50) {
    const path = '/officialreceipt';
    const query = `offset=${offset}&limit=${limit}`;
    console.log(`Fetching official receipts (offset=${offset}, limit=${limit})`);
    return await sendRequest('GET', path, null, query);
  }

  /**
   * Get a single official receipt by docno
   * Endpoint: GET /officialreceipt/*?docno={docno}
   */
  async getOfficialReceipt(docno) {
    const path = '/officialreceipt/*';
    const query = `docno=${encodeURIComponent(docno)}`;
    console.log(`Fetching official receipt ${docno}`);
    return await sendRequest('GET', path, null, query);
  }

  /**
   * Create a new official receipt
   * Endpoint: POST /officialreceipt
   */
  async createOfficialReceipt(payload) {
    const path = '/officialreceipt';
    console.log('Creating official receipt');
    return await sendRequest('POST', path, payload);
  }

  /**
   * Update an existing official receipt
   * Endpoint: PUT /officialreceipt/{dockey}
   */
  async updateOfficialReceipt(dockey, payload) {
    const path = `/officialreceipt/${dockey}`;

    const existing = await sendRequest('GET', '/officialreceipt', null, `dockey=${dockey}`);
    const updatecount = existing.data?.updatecount || 0;
    const finalPayload = { ...payload, updatecount: updatecount + 1 };

    console.log(`Updating official receipt dockey=${dockey}`);
    return await sendRequest('PUT', path, finalPayload);
  }

  /**
   * Delete an official receipt
   * Endpoint: DELETE /officialreceipt/{dockey}
   */
  async deleteOfficialReceipt(dockey) {
    const path = `/officialreceipt/${dockey}`;
    console.log(`Deleting official receipt dockey=${dockey}`);
    return await sendRequest('DELETE', path);
  }

  /**
   * Get customer payment list with pagination
   * Endpoint: GET /customerpayment
   */
  async getCustomerPayments(offset = 0, limit = 50) {
    const path = '/customerpayment';
    const query = `offset=${offset}&limit=${limit}`;
    console.log(`Fetching customer payments (offset=${offset}, limit=${limit})`);
    return await sendRequest('GET', path, null, query);
  }

  /**
   * Get a single customer payment by docno
   * Endpoint: GET /customerpayment/*?docno={docno}
   */
  async getCustomerPayment(docno) {
    const path = '/customerpayment/*';
    const query = `docno=${encodeURIComponent(docno)}`;
    console.log(`Fetching customer payment ${docno}`);
    return await sendRequest('GET', path, null, query);
  }

  /**
   * Create a new customer payment
   * Endpoint: POST /customerpayment
   */
  async createCustomerPayment(payload) {
    const path = '/customerpayment';
    console.log('Creating customer payment');
    return await sendRequest('POST', path, payload);
  }

  /**
   * Update an existing customer payment
   * Endpoint: PUT /customerpayment/{dockey}
   */
  async updateCustomerPayment(dockey, payload) {
    const path = `/customerpayment/${dockey}`;

    const existing = await sendRequest('GET', '/customerpayment', null, `dockey=${dockey}`);
    const updatecount = existing.data?.updatecount || 0;
    const finalPayload = { ...payload, updatecount: updatecount + 1 };

    console.log(`Updating customer payment dockey=${dockey}`);
    return await sendRequest('PUT', path, finalPayload);
  }

  /**
   * Delete a customer payment
   * Endpoint: DELETE /customerpayment/{dockey}
   */
  async deleteCustomerPayment(dockey) {
    const path = `/customerpayment/${dockey}`;
    console.log(`Deleting customer payment dockey=${dockey}`);
    return await sendRequest('DELETE', path);
  }

  /**
   * Get stock transfer list with pagination
   * Endpoint: GET /stocktransfer
   */
  async getStockTransfers(offset = 0, limit = 50) {
    const path = '/stocktransfer';
    const query = `offset=${offset}&limit=${limit}`;
    console.log(`Fetching stock transfers (offset=${offset}, limit=${limit})`);
    return await sendRequest('GET', path, null, query);
  }

  /**
   * Get a single stock transfer by docno
   * Endpoint: GET /stocktransfer/*?docno={docno}
   */
  async getStockTransfer(docno) {
    const path = '/stocktransfer/*';
    const query = `docno=${encodeURIComponent(docno)}`;
    console.log(`Fetching stock transfer ${docno}`);
    return await sendRequest('GET', path, null, query);
  }

  /**
   * Create a new stock transfer
   * Endpoint: POST /stocktransfer
   */
  async createStockTransfer(payload) {
    const path = '/stocktransfer';
    console.log('Creating stock transfer');
    return await sendRequest('POST', path, payload);
  }

  /**
   * Update an existing stock transfer
   * Endpoint: PUT /stocktransfer/{dockey}
   */
  async updateStockTransfer(dockey, payload) {
    const path = `/stocktransfer/${dockey}`;

    const existing = await sendRequest('GET', '/stocktransfer', null, `dockey=${dockey}`);
    const updatecount = existing.data?.updatecount || 0;
    const finalPayload = { ...payload, updatecount: updatecount + 1 };

    console.log(`Updating stock transfer dockey=${dockey}`);
    return await sendRequest('PUT', path, finalPayload);
  }

  /**
   * Delete a stock transfer
   * Endpoint: DELETE /stocktransfer/{dockey}
   */
  async deleteStockTransfer(dockey) {
    const path = `/stocktransfer/${dockey}`;
    console.log(`Deleting stock transfer dockey=${dockey}`);
    return await sendRequest('DELETE', path);
  }

  /**
   * Get stock received list with pagination
   * Endpoint: GET /stockreceived
   */
  async getStockReceived(offset = 0, limit = 50) {
    const path = '/stockreceived';
    const query = `offset=${offset}&limit=${limit}`;
    console.log(`Fetching stock received (offset=${offset}, limit=${limit})`);
    return await sendRequest('GET', path, null, query);
  }

  /**
   * Get a single stock received by docno
   * Endpoint: GET /stockreceived/*?docno={docno}
   */
  async getStockReceivedDetail(docno) {
    const path = '/stockreceived/*';
    const query = `docno=${encodeURIComponent(docno)}`;
    console.log(`Fetching stock received ${docno}`);
    return await sendRequest('GET', path, null, query);
  }

  /**
   * Create a new stock received
   * Endpoint: POST /stockreceived
   */
  async createStockReceived(payload) {
    const path = '/stockreceived';
    console.log('Creating stock received');
    return await sendRequest('POST', path, payload);
  }

  /**
   * Update an existing stock received
   * Endpoint: PUT /stockreceived/{dockey}
   */
  async updateStockReceived(dockey, payload) {
    const path = `/stockreceived/${dockey}`;

    const existing = await sendRequest('GET', '/stockreceived', null, `dockey=${dockey}`);
    const updatecount = existing.data?.updatecount || 0;
    const finalPayload = { ...payload, updatecount: updatecount + 1 };

    console.log(`Updating stock received dockey=${dockey}`);
    return await sendRequest('PUT', path, finalPayload);
  }

  /**
   * Delete a stock received
   * Endpoint: DELETE /stockreceived/{dockey}
   */
  async deleteStockReceived(dockey) {
    const path = `/stockreceived/${dockey}`;
    console.log(`Deleting stock received dockey=${dockey}`);
    return await sendRequest('DELETE', path);
  }

  /**
   * Get API version
   * Endpoint: GET /version
   */
  async getVersion() {
    const path = '/version';
    console.log('Fetching API version');
    return await sendRequest('GET', path);
  }

  /**
   * Get bank balance (from sales invoices and customer payments)
   * Uses: /salesinvoice and /customerpayment endpoints
   */
  async getBankBalance() {
    try {
      // Get recent sales invoices to calculate receivables
      const salesResponse = await this.getSalesInvoices(0, 10);
      const salesData = salesResponse.data || [];

      // Get recent customer payments
      const paymentsResponse = await this.getCustomerPayments(0, 10);
      const paymentsData = paymentsResponse.data || [];

      // Calculate totals
      const totalSales = salesData.reduce((sum, inv) => sum + (inv.docamt || 0), 0);
      const totalPayments = paymentsData.reduce((sum, pay) => sum + (pay.docamt || 0), 0);

      // Net balance (sales - payments)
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

  /**
   * Get account receivables with aging
   * Uses: /salesinvoice endpoint
   */
  async getAccountReceivables() {
    try {
      // Get sales invoices
      const response = await this.getSalesInvoices(0, 50);
      const invoices = response.data || [];

      // Calculate aging buckets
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
          // IMPORTANT: Convert docamt to number to avoid string concatenation
          // Use localdocamt if available (for foreign currency invoices)
          const amount = parseFloat(invoice.localdocamt || invoice.docamt) || 0;

          // Aging buckets based on days since invoice date
          // Current: 0-30 days (not yet overdue)
          // 1-30 Days overdue: 31-60 days
          // 31-60 Days overdue: 61-90 days
          // 61-90 Days overdue: 91-120 days
          // 90+ Days overdue: 120+ days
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

      // Calculate totals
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

  /**
   * Get financial summary
   * Uses: /salesinvoice and /purchaseinvoice endpoints
   */
  async getFinancialSummary() {
    try {
      const currentMonth = new Date();
      const monthStart = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1);
      const monthEnd = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 0);

      // Get sales invoices for current month
      const salesResponse = await this.getSalesInvoices(0, 50);
      const salesInvoices = salesResponse.data || [];

      // Get purchase invoices for current month
      const purchaseResponse = await this.getPurchaseInvoices(0, 50);
      const purchaseInvoices = purchaseResponse.data || [];

      // Filter invoices by date range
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

      // Calculate totals
      const revenue = currentMonthSales.reduce((sum, inv) => sum + (inv.docamt || 0), 0);
      const expenses = currentMonthPurchases.reduce((sum, inv) => sum + (inv.docamt || 0), 0);

      // Get previous month for comparison
      const prevMonthStart = new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1);
      const prevMonthEnd = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 0);

      const prevSalesResponse = await this.getSalesInvoices(0, 50);
      const prevSalesInvoices = prevSalesResponse.data || [];

      const prevMonthSales = prevSalesInvoices.filter(inv => {
        if (inv.docdate) {
          const invDate = new Date(inv.docdate);
          return invDate >= prevMonthStart && invDate < prevMonthEnd;
        }
        return false;
      });

      const prevRevenue = prevMonthSales.reduce((sum, inv) => sum + (inv.docamt || 0), 0);

      return {
        revenue,
        expenses,
        profit: revenue - expenses,
        period: 'current_month',
        previousRevenue: prevRevenue,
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

  /**
   * Get sales quotations list with pagination
   * Endpoint: GET /salesquotation
   */
  async getSalesQuotations(offset = 0, limit = 50) {
    const path = '/salesquotation';
    const query = `offset=${offset}&limit=${limit}`;
    console.log(`Fetching sales quotations (offset=${offset}, limit=${limit})`);
    return await sendRequest('GET', path, null, query);
  }

  /**
   * Get a single sales quotation by docno
   * Endpoint: GET /salesquotation?docno={docno}
   */
  async getSalesQuotation(docno) {
    const path = '/salesquotation';
    const query = `docno=${encodeURIComponent(docno)}`;
    console.log(`Fetching sales quotation ${docno}`);
    return await sendRequest('GET', path, null, query);
  }

  /**
   * Get sales quotation with full details
   * Note: The /salesquotation/* endpoint returns 401, so we use the regular endpoint
   * Endpoint: GET /salesquotation?docno={docno}
   */
  async getSalesQuotationDetail(docno) {
    const path = '/salesquotation';
    const query = `docno=${encodeURIComponent(docno)}`;
    console.log(`Fetching sales quotation details for ${docno}`);
    return await sendRequest('GET', path, null, query);
  }

  /**
   * Create a new sales quotation
   * Endpoint: POST /salesquotation
   */
  async createSalesQuotation(payload) {
    const path = '/salesquotation';
    console.log('Creating sales quotation');
    return await sendRequest('POST', path, payload);
  }

  /**
   * Update an existing sales quotation
   * Endpoint: PUT /salesquotation/{dockey}
   */
  async updateSalesQuotation(dockey, payload) {
    const path = `/salesquotation/${dockey}`;
    console.log(`Updating sales quotation dockey=${dockey}`);
    return await sendRequest('PUT', path, payload);
  }

  /**
   * Delete a sales quotation
   * Endpoint: DELETE /salesquotation/{dockey}
   */
  async deleteSalesQuotation(dockey) {
    const path = `/salesquotation/${dockey}`;
    console.log(`Deleting sales quotation dockey=${dockey}`);
    return await sendRequest('DELETE', path);
  }

  /**
   * Get suppliers list
   * Endpoint: GET /supplier
   */
  async getSuppliers(offset = 0, limit = 50) {
    const path = `/supplier?offset=${offset}&limit=${limit}`;
    console.log(`Fetching suppliers (offset=${offset}, limit=${limit})`);
    return await sendRequest('GET', path);
  }

  /**
   * Get supplier by code
   * Endpoint: GET /supplier/{code}
   */
  async getSupplier(code) {
    const path = `/supplier/${code}`;
    console.log(`Fetching supplier code=${code}`);
    return await sendRequest('GET', path);
  }

  /**
   * Create supplier
   * Endpoint: POST /supplier
   */
  async createSupplier(payload) {
    const path = '/supplier';
    console.log('Creating supplier');
    return await sendRequest('POST', path, payload);
  }

  /**
   * Update supplier
   * Endpoint: PUT /supplier/{code}
   */
  async updateSupplier(code, payload) {
    const path = `/supplier/${code}`;
    console.log(`Updating supplier code=${code}`);
    return await sendRequest('PUT', path, payload);
  }

  /**
   * Delete supplier
   * Endpoint: DELETE /supplier/{code}
   */
  async deleteSupplier(code) {
    const path = `/supplier/${code}`;
    console.log(`Deleting supplier code=${code}`);
    return await sendRequest('DELETE', path);
  }

  /**
   * Get purchase orders list
   * Endpoint: GET /purchaseorder
   */
  async getPurchaseOrders(offset = 0, limit = 50) {
    const path = `/purchaseorder?offset=${offset}&limit=${limit}`;
    console.log(`Fetching purchase orders (offset=${offset}, limit=${limit})`);
    return await sendRequest('GET', path);
  }

  /**
   * Get purchase order by docno
   * Endpoint: GET /purchaseorder/{docno}
   */
  async getPurchaseOrder(docno) {
    const path = `/purchaseorder/${docno}`;
    console.log(`Fetching purchase order docno=${docno}`);
    return await sendRequest('GET', path);
  }

  /**
   * Create purchase order
   * Endpoint: POST /purchaseorder
   */
  async createPurchaseOrder(payload) {
    const path = '/purchaseorder';
    console.log('Creating purchase order');
    return await sendRequest('POST', path, payload);
  }

  /**
   * Update purchase order
   * Endpoint: PUT /purchaseorder/{dockey}
   */
  async updatePurchaseOrder(dockey, payload) {
    const path = `/purchaseorder/${dockey}`;
    console.log(`Updating purchase order dockey=${dockey}`);
    return await sendRequest('PUT', path, payload);
  }

  /**
   * Delete purchase order
   * Endpoint: DELETE /purchaseorder/{dockey}
   */
  async deletePurchaseOrder(dockey) {
    const path = `/purchaseorder/${dockey}`;
    console.log(`Deleting purchase order dockey=${dockey}`);
    return await sendRequest('DELETE', path);
  }

  /**
   * Get delivery orders list
   * Endpoint: GET /deliveryorder
   */
  async getDeliveryOrders(offset = 0, limit = 50) {
    const path = `/deliveryorder?offset=${offset}&limit=${limit}`;
    console.log(`Fetching delivery orders (offset=${offset}, limit=${limit})`);
    return await sendRequest('GET', path);
  }

  /**
   * Get delivery order by docno
   * Endpoint: GET /deliveryorder/{docno}
   */
  async getDeliveryOrder(docno) {
    const path = `/deliveryorder/${docno}`;
    console.log(`Fetching delivery order docno=${docno}`);
    return await sendRequest('GET', path);
  }

  /**
   * Create delivery order
   * Endpoint: POST /deliveryorder
   */
  async createDeliveryOrder(payload) {
    const path = '/deliveryorder';
    console.log('Creating delivery order');
    return await sendRequest('POST', path, payload);
  }

  /**
   * Update delivery order
   * Endpoint: PUT /deliveryorder/{dockey}
   */
  async updateDeliveryOrder(dockey, payload) {
    const path = `/deliveryorder/${dockey}`;
    console.log(`Updating delivery order dockey=${dockey}`);
    return await sendRequest('PUT', path, payload);
  }

  /**
   * Delete delivery order
   * Endpoint: DELETE /deliveryorder/{dockey}
   */
  async deleteDeliveryOrder(dockey) {
    const path = `/deliveryorder/${dockey}`;
    console.log(`Deleting delivery order dockey=${dockey}`);
    return await sendRequest('DELETE', path);
  }

  /**
   * Get sales orders list
   * Endpoint: GET /salesorder
   */
  async getSalesOrders(offset = 0, limit = 50) {
    const path = `/salesorder?offset=${offset}&limit=${limit}`;
    console.log(`Fetching sales orders (offset=${offset}, limit=${limit})`);
    return await sendRequest('GET', path);
  }

  /**
   * Get sales order by docno
   * Endpoint: GET /salesorder/{docno}
   */
  async getSalesOrder(docno) {
    const path = `/salesorder/${docno}`;
    console.log(`Fetching sales order docno=${docno}`);
    return await sendRequest('GET', path);
  }

  /**
   * Create sales order
   * Endpoint: POST /salesorder
   */
  async createSalesOrder(payload) {
    const path = '/salesorder';
    console.log('Creating sales order');
    return await sendRequest('POST', path, payload);
  }

  /**
   * Update sales order
   * Endpoint: PUT /salesorder/{dockey}
   */
  async updateSalesOrder(dockey, payload) {
    const path = `/salesorder/${dockey}`;
    console.log(`Updating sales order dockey=${dockey}`);
    return await sendRequest('PUT', path, payload);
  }

  /**
   * Delete sales order
   * Endpoint: DELETE /salesorder/{dockey}
   */
  async deleteSalesOrder(dockey) {
    const path = `/salesorder/${dockey}`;
    console.log(`Deleting sales order dockey=${dockey}`);
    return await sendRequest('DELETE', path);
  }
}

export default SQLAccountingAPI;
