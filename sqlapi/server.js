import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import SQLAccountingAPI from './src/api/sqlApiClient.js';
import glmClient from './src/api/glmClient.js';
import activityTracker from './src/utils/activityTracker.js';

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Initialize API client
const api = new SQLAccountingAPI();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// API Routes

/**
 * Get bank balance
 * Calculates from sales invoices and customer payments
 */
app.get('/api/bank-balance', async (req, res) => {
  try {
    console.log('\n=== Fetching Bank Balance ===');
    const data = await api.getBankBalance();
    res.json(data);
  } catch (error) {
    console.error('Error fetching bank balance:', error);
    res.status(500).json({
      error: 'Failed to fetch bank balance',
      message: error.message
    });
  }
});

/**
 * Get account receivables with aging
 */
app.get('/api/account-receivables', async (req, res) => {
  try {
    console.log('\n=== Fetching Account Receivables ===');
    const data = await api.getAccountReceivables();
    res.json(data);
  } catch (error) {
    console.error('Error fetching account receivables:', error);
    res.status(500).json({
      error: 'Failed to fetch account receivables',
      message: error.message
    });
  }
});

/**
 * Get financial summary
 */
app.get('/api/financial-summary', async (req, res) => {
  try {
    console.log('\n=== Fetching Financial Summary ===');
    const data = await api.getFinancialSummary();
    res.json(data);
  } catch (error) {
    console.error('Error fetching financial summary:', error);
    res.status(500).json({
      error: 'Failed to fetch financial summary',
      message: error.message
    });
  }
});

/**
 * Get sales invoices list
 */
app.get('/api/sales-invoices', async (req, res) => {
  try {
    const offset = parseInt(req.query.offset) || 0;
    const limit = parseInt(req.query.limit) || 10;
    console.log(`\n=== Fetching Sales Invoices (offset=${offset}, limit=${limit}) ===`);
    const data = await api.getSalesInvoices(offset, limit);
    res.json(data);
  } catch (error) {
    console.error('Error fetching sales invoices:', error);
    res.status(500).json({
      error: 'Failed to fetch sales invoices',
      message: error.message
    });
  }
});

/**
 * Get single sales invoice
 */
app.get('/api/sales-invoices/:docno', async (req, res) => {
  try {
    const { docno } = req.params;
    console.log(`\n=== Fetching Sales Invoice ${docno} ===`);
    const data = await api.getSalesInvoiceDetail(docno);
    res.json(data);
  } catch (error) {
    console.error('Error fetching sales invoice:', error);
    res.status(500).json({
      error: 'Failed to fetch sales invoice',
      message: error.message
    });
  }
});

/**
 * Get purchase invoices list
 */
app.get('/api/purchase-invoices', async (req, res) => {
  try {
    const offset = parseInt(req.query.offset) || 0;
    const limit = parseInt(req.query.limit) || 10;
    console.log(`\n=== Fetching Purchase Invoices (offset=${offset}, limit=${limit}) ===`);
    const data = await api.getPurchaseInvoices(offset, limit);
    res.json(data);
  } catch (error) {
    console.error('Error fetching purchase invoices:', error);
    res.status(500).json({
      error: 'Failed to fetch purchase invoices',
      message: error.message
    });
  }
});

/**
 * Get customers list
 */
app.get('/api/customers', async (req, res) => {
  try {
    const offset = parseInt(req.query.offset) || 0;
    const limit = parseInt(req.query.limit) || 10;
    console.log(`\n=== Fetching Customers (offset=${offset}, limit=${limit}) ===`);
    const data = await api.getCustomers(offset, limit);
    res.json(data);
  } catch (error) {
    console.error('Error fetching customers:', error);
    res.status(500).json({
      error: 'Failed to fetch customers',
      message: error.message
    });
  }
});

/**
 * Get stock items list
 */
app.get('/api/stock-items', async (req, res) => {
  try {
    const offset = parseInt(req.query.offset) || 0;
    const limit = parseInt(req.query.limit) || 10;
    console.log(`\n=== Fetching Stock Items (offset=${offset}, limit=${limit}) ===`);
    const data = await api.getStockItems(offset, limit);
    res.json(data);
  } catch (error) {
    console.error('Error fetching stock items:', error);
    res.status(500).json({
      error: 'Failed to fetch stock items',
      message: error.message
    });
  }
});

/**
 * Get single stock item
 */
app.get('/api/stock-items/:code', async (req, res) => {
  try {
    const { code } = req.params;
    console.log(`\n=== Fetching Stock Item ${code} ===`);
    const data = await api.getStockItem(code);
    res.json(data);
  } catch (error) {
    console.error('Error fetching stock item:', error);
    res.status(500).json({
      error: 'Failed to fetch stock item',
      message: error.message
    });
  }
});

/**
 * Get journal entries list
 */
app.get('/api/journal-entries', async (req, res) => {
  try {
    const offset = parseInt(req.query.offset) || 0;
    const limit = parseInt(req.query.limit) || 10;
    console.log(`\n=== Fetching Journal Entries (offset=${offset}, limit=${limit}) ===`);
    const data = await api.getJournalEntries(offset, limit);
    res.json(data);
  } catch (error) {
    console.error('Error fetching journal entries:', error);
    res.status(500).json({
      error: 'Failed to fetch journal entries',
      message: error.message
    });
  }
});

/**
 * Get payment vouchers list
 */
app.get('/api/payment-vouchers', async (req, res) => {
  try {
    const offset = parseInt(req.query.offset) || 0;
    const limit = parseInt(req.query.limit) || 10;
    console.log(`\n=== Fetching Payment Vouchers (offset=${offset}, limit=${limit}) ===`);
    const data = await api.getPaymentVouchers(offset, limit);
    res.json(data);
  } catch (error) {
    console.error('Error fetching payment vouchers:', error);
    res.status(500).json({
      error: 'Failed to fetch payment vouchers',
      message: error.message
    });
  }
});

/**
 * Get official receipts list
 */
app.get('/api/official-receipts', async (req, res) => {
  try {
    const offset = parseInt(req.query.offset) || 0;
    const limit = parseInt(req.query.limit) || 10;
    console.log(`\n=== Fetching Official Receipts (offset=${offset}, limit=${limit}) ===`);
    const data = await api.getOfficialReceipts(offset, limit);
    res.json(data);
  } catch (error) {
    console.error('Error fetching official receipts:', error);
    res.status(500).json({
      error: 'Failed to fetch official receipts',
      message: error.message
    });
  }
});

/**
 * Get single official receipt
 */
app.get('/api/official-receipts/:docno', async (req, res) => {
  try {
    const { docno } = req.params;
    console.log(`\n=== Fetching Official Receipt ${docno} ===`);
    const data = await api.getOfficialReceipt(docno);
    res.json(data);
  } catch (error) {
    console.error('Error fetching official receipt:', error);
    res.status(500).json({
      error: 'Failed to fetch official receipt',
      message: error.message
    });
  }
});

/**
 * Get customer payments list
 */
app.get('/api/customer-payments', async (req, res) => {
  try {
    const offset = parseInt(req.query.offset) || 0;
    const limit = parseInt(req.query.limit) || 10;
    console.log(`\n=== Fetching Customer Payments (offset=${offset}, limit=${limit}) ===`);
    const data = await api.getCustomerPayments(offset, limit);
    res.json(data);
  } catch (error) {
    console.error('Error fetching customer payments:', error);
    res.status(500).json({
      error: 'Failed to fetch customer payments',
      message: error.message
    });
  }
});

/**
 * Get API version
 */
app.get('/api/version', async (req, res) => {
  try {
    console.log('\n=== Fetching API Version ===');
    const data = await api.getVersion();
    res.json(data);
  } catch (error) {
    console.error('Error fetching API version:', error);
    res.status(500).json({
      error: 'Failed to fetch API version',
      message: error.message
    });
  }
});

/**
 * Get sales quotations list
 */
app.get('/api/quotations', async (req, res) => {
  try {
    const offset = parseInt(req.query.offset) || 0;
    const limit = parseInt(req.query.limit) || 10;
    console.log(`\n=== Fetching Sales Quotations (offset=${offset}, limit=${limit}) ===`);
    const data = await api.getSalesQuotations(offset, limit);
    res.json(data);
  } catch (error) {
    console.error('Error fetching sales quotations:', error);
    res.status(500).json({
      error: 'Failed to fetch sales quotations',
      message: error.message
    });
  }
});

/**
 * Get a single sales quotation by docno
 */
app.get('/api/quotations/:docno', async (req, res) => {
  try {
    const { docno } = req.params;
    console.log(`\n=== Fetching Sales Quotation ${docno} ===`);
    const result = await api.getSalesQuotation(docno);

    // API returns {pagination, data} format
    // Extract the first item from data array
    if (result.data && result.data.length > 0) {
      res.json(result.data[0]);
    } else {
      res.status(404).json({
        error: 'Quotation not found',
        docno
      });
    }
  } catch (error) {
    console.error('Error fetching sales quotation:', error);
    res.status(500).json({
      error: 'Failed to fetch sales quotation',
      message: error.message
    });
  }
});

/**
 * Get sales quotation details (master + detail)
 */
app.get('/api/quotations/:docno/details', async (req, res) => {
  try {
    const { docno } = req.params;
    console.log(`\n=== Fetching Sales Quotation Details for ${docno} ===`);
    const result = await api.getSalesQuotationDetail(docno);

    // API returns {pagination, data} format
    // Extract the first item from data array
    if (result.data && result.data.length > 0) {
      res.json(result.data[0]);
    } else {
      res.status(404).json({
        error: 'Quotation details not found',
        docno
      });
    }
  } catch (error) {
    console.error('Error fetching sales quotation details:', error);
    res.status(500).json({
      error: 'Failed to fetch sales quotation details',
      message: error.message
    });
  }
});

/**
 * Create a new sales quotation
 */
app.post('/api/quotations', async (req, res) => {
  try {
    console.log('\n=== Creating Sales Quotation ===');
    console.log('Request headers content-type:', req.headers['content-type']);
    console.log('Request body keys:', Object.keys(req.body));
    console.log('Request body:', JSON.stringify(req.body, null, 2));

    // Validate required fields
    if (!req.body.code || !req.body.docdate || req.body.docamt === undefined) {
      console.log('Validation failed - missing required fields');
      return res.status(400).json({
        error: 'Missing required fields',
        required: ['code', 'docdate', 'docamt'],
        received: req.body
      });
    }

    // Clean payload - only send required fields
    const cleanPayload = {
      code: String(req.body.code),
      docdate: String(req.body.docdate),
      docamt: parseFloat(req.body.docamt) || 0
    };

    // Only include description if it exists and is not empty
    if (req.body.description && req.body.description.trim() !== '') {
      cleanPayload.description = String(req.body.description).trim();
    }

    console.log('Clean payload:', JSON.stringify(cleanPayload, null, 2));

    const data = await api.createSalesQuotation(cleanPayload);
    res.json(data);
  } catch (error) {
    console.error('Error creating sales quotation:', error.message);
    console.error('Stack trace:', error.stack);

    // Send more detailed error info
    const errorResponse = {
      error: 'Failed to create sales quotation',
      message: error.message
    };

    if (error.response) {
      errorResponse.apiStatus = error.response.status;
      errorResponse.apiData = error.response.data;

      // Provide helpful message for common errors
      if (error.response.data && error.response.data.error) {
        const apiError = error.response.data.error.message;
        if (apiError.includes('Invalid Company Code')) {
          errorResponse.hint = 'The customer code you entered does not exist in your SQL Accounting database.';
          errorResponse.suggestion = 'Try using: 300-C0001 (C ART TECHNOLOGY HUB) or check your customer list at /api/customers';
        }
      }
    }

    res.status(500).json(errorResponse);
  }
});

/**
 * Update a sales quotation
 */
app.put('/api/quotations/:dockey', async (req, res) => {
  try {
    const { dockey } = req.params;
    console.log(`\n=== Updating Sales Quotation (dockey=${dockey}) ===`);
    console.log('Payload:', JSON.stringify(req.body, null, 2));
    const data = await api.updateSalesQuotation(dockey, req.body);
    res.json(data);
  } catch (error) {
    console.error('Error updating sales quotation:', error);
    res.status(500).json({
      error: 'Failed to update sales quotation',
      message: error.message
    });
  }
});

/**
 * Delete a sales quotation
 */
app.delete('/api/quotations/:dockey', async (req, res) => {
  try {
    const { dockey } = req.params;
    console.log(`\n=== Deleting Sales Quotation (dockey=${dockey}) ===`);
    const data = await api.deleteSalesQuotation(dockey);
    res.json(data);
  } catch (error) {
    console.error('Error deleting sales quotation:', error);
    res.status(500).json({
      error: 'Failed to delete sales quotation',
      message: error.message
    });
  }
});

/**
 * Get suppliers list
 */
app.get('/api/suppliers', async (req, res) => {
  try {
    const offset = parseInt(req.query.offset) || 0;
    const limit = parseInt(req.query.limit) || 50;
    console.log(`\n=== Fetching Suppliers (offset=${offset}, limit=${limit}) ===`);
    const data = await api.getSuppliers(offset, limit);
    res.json(data);
  } catch (error) {
    console.error('Error fetching suppliers:', error);
    res.status(500).json({
      error: 'Failed to fetch suppliers',
      message: error.message
    });
  }
});

/**
 * Get purchase orders list
 */
app.get('/api/purchase-orders', async (req, res) => {
  try {
    const offset = parseInt(req.query.offset) || 0;
    const limit = parseInt(req.query.limit) || 50;
    console.log(`\n=== Fetching Purchase Orders (offset=${offset}, limit=${limit}) ===`);
    const data = await api.getPurchaseOrders(offset, limit);
    res.json(data);
  } catch (error) {
    console.error('Error fetching purchase orders:', error);
    res.status(500).json({
      error: 'Failed to fetch purchase orders',
      message: error.message
    });
  }
});

/**
 * Get delivery orders list
 */
app.get('/api/delivery-orders', async (req, res) => {
  try {
    const offset = parseInt(req.query.offset) || 0;
    const limit = parseInt(req.query.limit) || 50;
    console.log(`\n=== Fetching Delivery Orders (offset=${offset}, limit=${limit}) ===`);
    const data = await api.getDeliveryOrders(offset, limit);
    res.json(data);
  } catch (error) {
    console.error('Error fetching delivery orders:', error);
    res.status(500).json({
      error: 'Failed to fetch delivery orders',
      message: error.message
    });
  }
});

/**
 * Get sales orders list
 */
app.get('/api/sales-orders', async (req, res) => {
  try {
    const offset = parseInt(req.query.offset) || 0;
    const limit = parseInt(req.query.limit) || 50;
    console.log(`\n=== Fetching Sales Orders (offset=${offset}, limit=${limit}) ===`);
    const data = await api.getSalesOrders(offset, limit);
    res.json(data);
  } catch (error) {
    console.error('Error fetching sales orders:', error);
    res.status(500).json({
      error: 'Failed to fetch sales orders',
      message: error.message
    });
  }
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

/**
 * Chat endpoint - AI assistant
 */
app.post('/api/chat', async (req, res) => {
  try {
    const { message, conversationHistory = [] } = req.body;

    if (!message || typeof message !== 'string') {
      return res.status(400).json({
        error: 'Message is required',
        message: 'Please provide a valid message'
      });
    }

    console.log('\n=== Chat Request ===');
    console.log('Message:', message);
    console.log('History length:', conversationHistory.length);

    // Build messages array
    const messages = [
      {
        role: 'system',
        content: glmClient.getSystemPrompt()
      },
      ...conversationHistory.slice(-10), // Keep last 10 messages for context
      {
        role: 'user',
        content: message
      }
    ];

    // Define tools for function calling
    const tools = [
      {
        type: 'function',
        function: {
          name: 'create_quotation',
          description: 'Create a new sales quotation. IMPORTANT: You must use the CUSTOMER CODE (like 300-C0001), NOT the customer name. If user provides a customer name, first call get_customers to find the correct code. Ask for date (YYYY-MM-DD), amount, and optional description.',
          parameters: {
            type: 'object',
            properties: {
              code: {
                type: 'string',
                description: 'Customer CODE in format like 300-C0001 (NOT the customer name!)'
              },
              docdate: {
                type: 'string',
                description: 'Document date in YYYY-MM-DD format'
              },
              docamt: {
                type: 'number',
                description: 'Quotation amount'
              },
              description: {
                type: 'string',
                description: 'Quotation description (optional)'
              }
            },
            required: ['code', 'docdate', 'docamt']
          }
        }
      },
      {
        type: 'function',
        function: {
          name: 'create_invoice',
          description: 'Create a new sales invoice. IMPORTANT: You must use the CUSTOMER CODE (like 300-C0001), NOT the customer name. If user provides a customer name, first call get_customers to find the correct code. Ask for date (YYYY-MM-DD), amount, and optional description.',
          parameters: {
            type: 'object',
            properties: {
              code: {
                type: 'string',
                description: 'Customer CODE in format like 300-C0001 (NOT the customer name!)'
              },
              docdate: {
                type: 'string',
                description: 'Document date in YYYY-MM-DD format'
              },
              docamt: {
                type: 'number',
                description: 'Invoice amount'
              },
              description: {
                type: 'string',
                description: 'Invoice description (optional)'
              }
            },
            required: ['code', 'docdate', 'docamt']
          }
        }
      },
      {
        type: 'function',
        function: {
          name: 'create_purchase_order',
          description: 'Create a new purchase order. IMPORTANT: You must use the SUPPLIER CODE (like 300-C0001), NOT the supplier name. If user provides a supplier name, first call get_suppliers to find the correct code. Ask for date (YYYY-MM-DD), amount, and optional description.',
          parameters: {
            type: 'object',
            properties: {
              code: {
                type: 'string',
                description: 'Supplier CODE in format like 300-C0001 (NOT the supplier name!)'
              },
              docdate: {
                type: 'string',
                description: 'Document date in YYYY-MM-DD format'
              },
              docamt: {
                type: 'number',
                description: 'Purchase order amount'
              },
              description: {
                type: 'string',
                description: 'Purchase order description (optional)'
              }
            },
            required: ['code', 'docdate', 'docamt']
          }
        }
      },
      {
        type: 'function',
        function: {
          name: 'create_delivery_order',
          description: 'Create a new delivery order. IMPORTANT: You must use the CUSTOMER CODE (like 300-C0001), NOT the customer name. If user provides a customer name, first call get_customers to find the correct code. Ask for date (YYYY-MM-DD), and reference document.',
          parameters: {
            type: 'object',
            properties: {
              code: {
                type: 'string',
                description: 'Customer CODE in format like 300-C0001 (NOT the customer name!)'
              },
              docdate: {
                type: 'string',
                description: 'Document date in YYYY-MM-DD format'
              },
              description: {
                type: 'string',
                description: 'Delivery order details or reference'
              }
            },
            required: ['code', 'docdate']
          }
        }
      },
      {
        type: 'function',
        function: {
          name: 'get_customers',
          description: 'Get list of customers with their codes and names. Use this when user provides a customer NAME to find the correct CODE. Returns a list of customers with code and companyname fields.',
          parameters: {
            type: 'object',
            properties: {
              limit: {
                type: 'number',
                description: 'Number of customers to retrieve (default: 50)'
              }
            },
            required: []
          }
        }
      },
      {
        type: 'function',
        function: {
          name: 'get_quotations',
          description: 'Get list of sales quotations',
          parameters: {
            type: 'object',
            properties: {
              limit: {
                type: 'number',
                description: 'Number of quotations to retrieve (default: 20)'
              }
            },
            required: []
          }
        }
      },
      {
        type: 'function',
        function: {
          name: 'get_stock_items',
          description: 'Get list of stock items/products. Returns item codes, descriptions, and stock quantities. Note: Items do not have standard prices - pricing is determined by customer or pricing tier.',
          parameters: {
            type: 'object',
            properties: {
              limit: {
                type: 'number',
                description: 'Number of items to retrieve (default: 50)'
              }
            },
            required: []
          }
        }
      },
      {
        type: 'function',
        function: {
          name: 'get_suppliers',
          description: 'Get list of suppliers with their codes and names. Use this when user needs supplier information or wants to create purchase orders.',
          parameters: {
            type: 'object',
            properties: {
              limit: {
                type: 'number',
                description: 'Number of suppliers to retrieve (default: 50)'
              }
            },
            required: []
          }
        }
      },
      {
        type: 'function',
        function: {
          name: 'get_invoices',
          description: 'Get list of sales invoices. Returns invoice numbers, customers, amounts, dates, and payment status.',
          parameters: {
            type: 'object',
            properties: {
              limit: {
                type: 'number',
                description: 'Number of invoices to retrieve (default: 20)'
              }
            },
            required: []
          }
        }
      },
      {
        type: 'function',
        function: {
          name: 'get_purchase_orders',
          description: 'Get list of purchase orders. Returns PO numbers, suppliers, amounts, and dates.',
          parameters: {
            type: 'object',
            properties: {
              limit: {
                type: 'number',
                description: 'Number of purchase orders to retrieve (default: 20)'
              }
            },
            required: []
          }
        }
      },
      {
        type: 'function',
        function: {
          name: 'get_delivery_orders',
          description: 'Get list of delivery orders. Returns DO numbers, customers, dates, and details.',
          parameters: {
            type: 'object',
            properties: {
              limit: {
                type: 'number',
                description: 'Number of delivery orders to retrieve (default: 20)'
              }
            },
            required: []
          }
        }
      },
      {
        type: 'function',
        function: {
          name: 'get_sales_orders',
          description: 'Get list of sales orders. Returns SO numbers, customers, amounts, and dates.',
          parameters: {
            type: 'object',
            properties: {
              limit: {
                type: 'number',
                description: 'Number of sales orders to retrieve (default: 20)'
              }
            },
            required: []
          }
        }
      },
      {
        type: 'function',
        function: {
          name: 'update_quotation',
          description: 'Update an existing sales quotation. Requires the dockey (document internal ID) and fields to update.',
          parameters: {
            type: 'object',
            properties: {
              dockey: {
                type: 'number',
                description: 'Document internal ID (dockey)'
              },
              code: {
                type: 'string',
                description: 'Customer code to update'
              },
              docdate: {
                type: 'string',
                description: 'Document date to update (YYYY-MM-DD)'
              },
              docamt: {
                type: 'number',
                description: 'Quotation amount to update'
              },
              description: {
                type: 'string',
                description: 'Description to update'
              }
            },
            required: ['dockey']
          }
        }
      },
      {
        type: 'function',
        function: {
          name: 'delete_quotation',
          description: 'Delete a sales quotation. Requires the dockey (document internal ID). WARNING: This cannot be undone!',
          parameters: {
            type: 'object',
            properties: {
              dockey: {
                type: 'number',
                description: 'Document internal ID (dockey) to delete'
              }
            },
            required: ['dockey']
          }
        }
      },
      {
        type: 'function',
        function: {
          name: 'update_invoice',
          description: 'Update an existing sales invoice. Requires the dockey (document internal ID) and fields to update.',
          parameters: {
            type: 'object',
            properties: {
              dockey: {
                type: 'number',
                description: 'Document internal ID (dockey)'
              },
              code: {
                type: 'string',
                description: 'Customer code to update'
              },
              docdate: {
                type: 'string',
                description: 'Document date to update (YYYY-MM-DD)'
              },
              docamt: {
                type: 'number',
                description: 'Invoice amount to update'
              },
              description: {
                type: 'string',
                description: 'Description to update'
              }
            },
            required: ['dockey']
          }
        }
      },
      {
        type: 'function',
        function: {
          name: 'delete_invoice',
          description: 'Delete a sales invoice. Requires the dockey (document internal ID). WARNING: This cannot be undone!',
          parameters: {
            type: 'object',
            properties: {
              dockey: {
                type: 'number',
                description: 'Document internal ID (dockey) to delete'
              }
            },
            required: ['dockey']
          }
        }
      },
      {
        type: 'function',
        function: {
          name: 'update_purchase_order',
          description: 'Update an existing purchase order. Requires the dockey (document internal ID) and fields to update.',
          parameters: {
            type: 'object',
            properties: {
              dockey: {
                type: 'number',
                description: 'Document internal ID (dockey)'
              },
              code: {
                type: 'string',
                description: 'Supplier code to update'
              },
              docdate: {
                type: 'string',
                description: 'Document date to update (YYYY-MM-DD)'
              },
              docamt: {
                type: 'number',
                description: 'Purchase order amount to update'
              },
              description: {
                type: 'string',
                description: 'Description to update'
              }
            },
            required: ['dockey']
          }
        }
      },
      {
        type: 'function',
        function: {
          name: 'delete_purchase_order',
          description: 'Delete a purchase order. Requires the dockey (document internal ID). WARNING: This cannot be undone!',
          parameters: {
            type: 'object',
            properties: {
              dockey: {
                type: 'number',
                description: 'Document internal ID (dockey) to delete'
              }
            },
            required: ['dockey']
          }
        }
      },
      {
        type: 'function',
        function: {
          name: 'update_delivery_order',
          description: 'Update an existing delivery order. Requires the dockey (document internal ID) and fields to update.',
          parameters: {
            type: 'object',
            properties: {
              dockey: {
                type: 'number',
                description: 'Document internal ID (dockey)'
              },
              code: {
                type: 'string',
                description: 'Customer code to update'
              },
              docdate: {
                type: 'string',
                description: 'Document date to update (YYYY-MM-DD)'
              },
              description: {
                type: 'string',
                description: 'Description to update'
              }
            },
            required: ['dockey']
          }
        }
      },
      {
        type: 'function',
        function: {
          name: 'delete_delivery_order',
          description: 'Delete a delivery order. Requires the dockey (document internal ID). WARNING: This cannot be undone!',
          parameters: {
            type: 'object',
            properties: {
              dockey: {
                type: 'number',
                description: 'Document internal ID (dockey) to delete'
              }
            },
            required: ['dockey']
          }
        }
      },
      {
        type: 'function',
        function: {
          name: 'create_payment_voucher',
          description: 'Create a new payment voucher. Payment vouchers are used to record payments made. Ask for date (YYYY-MM-DD), amount, description, and payment details.',
          parameters: {
            type: 'object',
            properties: {
              docdate: {
                type: 'string',
                description: 'Document date in YYYY-MM-DD format'
              },
              docamt: {
                type: 'number',
                description: 'Payment voucher amount'
              },
              description: {
                type: 'string',
                description: 'Payment description or payee name'
              }
            },
            required: ['docdate', 'docamt']
          }
        }
      },
      {
        type: 'function',
        function: {
          name: 'update_payment_voucher',
          description: 'Update an existing payment voucher. Requires the dockey (document internal ID) and fields to update.',
          parameters: {
            type: 'object',
            properties: {
              dockey: {
                type: 'number',
                description: 'Document internal ID (dockey)'
              },
              docdate: {
                type: 'string',
                description: 'Document date to update (YYYY-MM-DD)'
              },
              docamt: {
                type: 'number',
                description: 'Payment voucher amount to update'
              },
              description: {
                type: 'string',
                description: 'Description to update'
              }
            },
            required: ['dockey']
          }
        }
      },
      {
        type: 'function',
        function: {
          name: 'delete_payment_voucher',
          description: 'Delete a payment voucher. Requires the dockey (document internal ID). WARNING: This cannot be undone!',
          parameters: {
            type: 'object',
            properties: {
              dockey: {
                type: 'number',
                description: 'Document internal ID (dockey) to delete'
              }
            },
            required: ['dockey']
          }
        }
      },
      {
        type: 'function',
        function: {
          name: 'create_official_receipt',
          description: 'Create a new official receipt. Official receipts are used to record payments received from customers. IMPORTANT: You must use the CUSTOMER CODE (like 300-C0001), NOT the customer name.',
          parameters: {
            type: 'object',
            properties: {
              code: {
                type: 'string',
                description: 'Customer CODE in format like 300-C0001 (NOT the customer name!)'
              },
              docdate: {
                type: 'string',
                description: 'Document date in YYYY-MM-DD format'
              },
              docamt: {
                type: 'number',
                description: 'Receipt amount'
              },
              description: {
                type: 'string',
                description: 'Receipt description (optional)'
              }
            },
            required: ['code', 'docdate', 'docamt']
          }
        }
      },
      {
        type: 'function',
        function: {
          name: 'update_official_receipt',
          description: 'Update an existing official receipt. Requires the dockey (document internal ID) and fields to update.',
          parameters: {
            type: 'object',
            properties: {
              dockey: {
                type: 'number',
                description: 'Document internal ID (dockey)'
              },
              code: {
                type: 'string',
                description: 'Customer code to update'
              },
              docdate: {
                type: 'string',
                description: 'Document date to update (YYYY-MM-DD)'
              },
              docamt: {
                type: 'number',
                description: 'Receipt amount to update'
              },
              description: {
                type: 'string',
                description: 'Description to update'
              }
            },
            required: ['dockey']
          }
        }
      },
      {
        type: 'function',
        function: {
          name: 'delete_official_receipt',
          description: 'Delete an official receipt. Requires the dockey (document internal ID). WARNING: This cannot be undone!',
          parameters: {
            type: 'object',
            properties: {
              dockey: {
                type: 'number',
                description: 'Document internal ID (dockey) to delete'
              }
            },
            required: ['dockey']
          }
        }
      },
      {
        type: 'function',
        function: {
          name: 'get_payment_vouchers',
          description: 'Get list of payment vouchers. Returns PV numbers, dates, amounts, and descriptions.',
          parameters: {
            type: 'object',
            properties: {
              limit: {
                type: 'number',
                description: 'Number of payment vouchers to retrieve (default: 20)'
              }
            },
            required: []
          }
        }
      },
      {
        type: 'function',
        function: {
          name: 'get_official_receipts',
          description: 'Get list of official receipts. Returns OR numbers, customers, amounts, and dates.',
          parameters: {
            type: 'object',
            properties: {
              limit: {
                type: 'number',
                description: 'Number of official receipts to retrieve (default: 20)'
              }
            },
            required: []
          }
        }
      }
    ];

    // Call GLM API
    const response = await glmClient.chat(messages, tools);

    if (!response.success) {
      activityTracker.addActivity('chat', 'Chat message processed', { error: response.error }, 'error');
      return res.status(500).json({
        error: 'Failed to process chat message',
        message: response.error
      });
    }

    // Handle tool calls in a loop (multi-turn function calling)
    let currentMessages = messages;
    let currentResponse = response;
    let allToolResults = [];
    let maxIterations = 5; // Prevent infinite loops
    let iteration = 0;

    while (currentResponse.toolCalls && currentResponse.toolCalls.length > 0 && iteration < maxIterations) {
      iteration++;
      console.log(`\n=== Processing tool calls (iteration ${iteration}) ===`);

      const toolResults = [];

      for (const toolCall of currentResponse.toolCalls) {
        const functionName = toolCall.function.name;
        const functionArgs = JSON.parse(toolCall.function.arguments);

        console.log(`\n=== Tool Call: ${functionName} ===`);
        console.log('Arguments:', functionArgs);

        let toolResult;
        try {
          switch (functionName) {
            case 'create_quotation':
              const qtData = await api.createSalesQuotation(functionArgs);
              toolResult = {
                success: true,
                data: qtData,
                message: `Created quotation ${qtData.docno} for RM ${parseFloat(qtData.docamt).toFixed(2)}`
              };
              activityTracker.addActivity('create_quotation', `Created quotation ${qtData.docno}`, {
                customer: functionArgs.code,
                amount: functionArgs.docamt
              });
              break;

            case 'create_invoice':
              const invData = await api.createSalesInvoice(functionArgs);
              toolResult = {
                success: true,
                data: invData,
                message: `Created invoice ${invData.docno} for RM ${parseFloat(invData.docamt).toFixed(2)}`
              };
              activityTracker.addActivity('create_invoice', `Created invoice ${invData.docno}`, {
                customer: functionArgs.code,
                amount: functionArgs.docamt
              });
              break;

            case 'create_purchase_order':
              const poData = await api.createPurchaseOrder(functionArgs);
              toolResult = {
                success: true,
                data: poData,
                message: `Created purchase order ${poData.docno} for RM ${parseFloat(poData.docamt).toFixed(2)}`
              };
              activityTracker.addActivity('create_purchase_order', `Created purchase order ${poData.docno}`, {
                supplier: functionArgs.code,
                amount: functionArgs.docamt
              });
              break;

            case 'create_delivery_order':
              const doData = await api.createDeliveryOrder(functionArgs);
              toolResult = {
                success: true,
                data: doData,
                message: `Created delivery order ${doData.docno}`
              };
              activityTracker.addActivity('create_delivery_order', `Created delivery order ${doData.docno}`, {
                customer: functionArgs.code
              });
              break;

            case 'get_customers':
              const customerLimit = functionArgs.limit || 50;
              const customers = await api.getCustomers(0, customerLimit);
              toolResult = {
                success: true,
                data: customers.data?.map(c => ({
                  code: c.code,
                  name: c.companyname
                })) || [],
                message: `Found ${customers.data?.length || 0} customers. Use the 'code' field (not name) when creating documents.`
              };
              activityTracker.addActivity('view_data', `Retrieved customer list`, {
                count: customers.data?.length || 0
              });
              break;

            case 'get_quotations':
              const quotations = await api.getSalesQuotations(0, functionArgs.limit || 20);
              toolResult = {
                success: true,
                data: quotations.data?.slice(0, 10).map(q => ({
                  docno: q.docno,
                  customer: q.companyname,
                  amount: q.docamt,
                  date: q.docdate
                })) || [],
                message: `Found ${quotations.data?.length || 0} quotations`
              };
              activityTracker.addActivity('view_data', `Retrieved quotation list`, {
                count: quotations.data?.length || 0
              });
              break;

            case 'get_stock_items':
              const stockLimit = functionArgs.limit || 50;
              const stockItems = await api.getStockItems(0, stockLimit);
              toolResult = {
                success: true,
                data: stockItems.data?.map(item => ({
                  code: item.code,
                  description: item.description,
                  quantity: item.balsqty || 0
                })) || [],
                message: `Found ${stockItems.data?.length || 0} stock items. Note: Prices are customer-specific and not included.`
              };
              activityTracker.addActivity('view_data', `Retrieved stock items list`, {
                count: stockItems.data?.length || 0
              });
              break;

            case 'get_suppliers':
              const supplierLimit = functionArgs.limit || 50;
              const suppliers = await api.getSuppliers(0, supplierLimit);
              toolResult = {
                success: true,
                data: suppliers.data?.map(s => ({
                  code: s.code,
                  name: s.companyname
                })) || [],
                message: `Found ${suppliers.data?.length || 0} suppliers. Use the 'code' field when creating documents.`
              };
              activityTracker.addActivity('view_data', `Retrieved supplier list`, {
                count: suppliers.data?.length || 0
              });
              break;

            case 'get_invoices':
              const invoiceLimit = functionArgs.limit || 20;
              const invoices = await api.getSalesInvoices(0, invoiceLimit);
              toolResult = {
                success: true,
                data: invoices.data?.slice(0, 10).map(inv => ({
                  docno: inv.docno,
                  customer: inv.companyname,
                  amount: inv.localdocamt || inv.docamt,
                  date: inv.docdate,
                  status: inv.status || 'Outstanding'
                })) || [],
                message: `Found ${invoices.data?.length || 0} invoices`
              };
              activityTracker.addActivity('view_data', `Retrieved invoice list`, {
                count: invoices.data?.length || 0
              });
              break;

            case 'get_purchase_orders':
              const poLimit = functionArgs.limit || 20;
              const purchaseOrders = await api.getPurchaseOrders(0, poLimit);
              toolResult = {
                success: true,
                data: purchaseOrders.data?.slice(0, 10).map(po => ({
                  docno: po.docno,
                  supplier: po.companyname,
                  amount: po.localdocamt || po.docamt,
                  date: po.docdate
                })) || [],
                message: `Found ${purchaseOrders.data?.length || 0} purchase orders`
              };
              activityTracker.addActivity('view_data', `Retrieved purchase order list`, {
                count: purchaseOrders.data?.length || 0
              });
              break;

            case 'get_delivery_orders':
              const doLimit = functionArgs.limit || 20;
              const deliveryOrders = await api.getDeliveryOrders(0, doLimit);
              toolResult = {
                success: true,
                data: deliveryOrders.data?.slice(0, 10).map(doDoc => ({
                  docno: doDoc.docno,
                  customer: doDoc.companyname,
                  date: doDoc.docdate
                })) || [],
                message: `Found ${deliveryOrders.data?.length || 0} delivery orders`
              };
              activityTracker.addActivity('view_data', `Retrieved delivery order list`, {
                count: deliveryOrders.data?.length || 0
              });
              break;

            case 'get_sales_orders':
              const soLimit = functionArgs.limit || 20;
              const salesOrders = await api.getSalesOrders(0, soLimit);
              toolResult = {
                success: true,
                data: salesOrders.data?.slice(0, 10).map(so => ({
                  docno: so.docno,
                  customer: so.companyname,
                  amount: so.localdocamt || so.docamt,
                  date: so.docdate
                })) || [],
                message: `Found ${salesOrders.data?.length || 0} sales orders`
              };
              activityTracker.addActivity('view_data', `Retrieved sales order list`, {
                count: salesOrders.data?.length || 0
              });
              break;

            case 'get_payment_vouchers':
              const pvLimit = functionArgs.limit || 20;
              const paymentVouchers = await api.getPaymentVouchers(0, pvLimit);
              toolResult = {
                success: true,
                data: paymentVouchers.data?.slice(0, 10).map(pv => ({
                  docno: pv.docno,
                  date: pv.docdate,
                  amount: pv.docamt,
                  description: pv.description
                })) || [],
                message: `Found ${paymentVouchers.data?.length || 0} payment vouchers`
              };
              activityTracker.addActivity('view_data', `Retrieved payment voucher list`, {
                count: paymentVouchers.data?.length || 0
              });
              break;

            case 'get_official_receipts':
              const orLimit = functionArgs.limit || 20;
              const officialReceipts = await api.getOfficialReceipts(0, orLimit);
              toolResult = {
                success: true,
                data: officialReceipts.data?.slice(0, 10).map(or => ({
                  docno: or.docno,
                  date: or.docdate,
                  amount: or.docamt,
                  customer: or.code
                })) || [],
                message: `Found ${officialReceipts.data?.length || 0} official receipts`
              };
              activityTracker.addActivity('view_data', `Retrieved official receipt list`, {
                count: officialReceipts.data?.length || 0
              });
              break;

            case 'update_quotation':
              const updatedQt = await api.updateSalesQuotation(functionArgs.dockey, functionArgs);
              toolResult = {
                success: true,
                data: updatedQt,
                message: `Updated quotation ${updatedQt.docno || `dockey ${functionArgs.dockey}`}`
              };
              activityTracker.addActivity('update_quotation', `Updated quotation`, {
                dockey: functionArgs.dockey
              });
              break;

            case 'delete_quotation':
              await api.deleteSalesQuotation(functionArgs.dockey);
              toolResult = {
                success: true,
                message: `Deleted quotation with dockey ${functionArgs.dockey}`
              };
              activityTracker.addActivity('delete_quotation', `Deleted quotation`, {
                dockey: functionArgs.dockey
              });
              break;

            case 'update_invoice':
              const updatedInv = await api.updateSalesInvoice(functionArgs.dockey, functionArgs);
              toolResult = {
                success: true,
                data: updatedInv,
                message: `Updated invoice ${updatedInv.docno || `dockey ${functionArgs.dockey}`}`
              };
              activityTracker.addActivity('update_invoice', `Updated invoice`, {
                dockey: functionArgs.dockey
              });
              break;

            case 'delete_invoice':
              await api.deleteSalesInvoice(functionArgs.dockey);
              toolResult = {
                success: true,
                message: `Deleted invoice with dockey ${functionArgs.dockey}`
              };
              activityTracker.addActivity('delete_invoice', `Deleted invoice`, {
                dockey: functionArgs.dockey
              });
              break;

            case 'update_purchase_order':
              const updatedPO = await api.updatePurchaseOrder(functionArgs.dockey, functionArgs);
              toolResult = {
                success: true,
                data: updatedPO,
                message: `Updated purchase order ${updatedPO.docno || `dockey ${functionArgs.dockey}`}`
              };
              activityTracker.addActivity('update_purchase_order', `Updated purchase order`, {
                dockey: functionArgs.dockey
              });
              break;

            case 'delete_purchase_order':
              await api.deletePurchaseOrder(functionArgs.dockey);
              toolResult = {
                success: true,
                message: `Deleted purchase order with dockey ${functionArgs.dockey}`
              };
              activityTracker.addActivity('delete_purchase_order', `Deleted purchase order`, {
                dockey: functionArgs.dockey
              });
              break;

            case 'update_delivery_order':
              const updatedDO = await api.updateDeliveryOrder(functionArgs.dockey, functionArgs);
              toolResult = {
                success: true,
                data: updatedDO,
                message: `Updated delivery order ${updatedDO.docno || `dockey ${functionArgs.dockey}`}`
              };
              activityTracker.addActivity('update_delivery_order', `Updated delivery order`, {
                dockey: functionArgs.dockey
              });
              break;

            case 'delete_delivery_order':
              await api.deleteDeliveryOrder(functionArgs.dockey);
              toolResult = {
                success: true,
                message: `Deleted delivery order with dockey ${functionArgs.dockey}`
              };
              activityTracker.addActivity('delete_delivery_order', `Deleted delivery order`, {
                dockey: functionArgs.dockey
              });
              break;

            case 'create_payment_voucher':
              const pvData = await api.createPaymentVoucher(functionArgs);
              toolResult = {
                success: true,
                data: pvData,
                message: `Created payment voucher ${pvData.docno} for RM ${parseFloat(pvData.docamt).toFixed(2)}`
              };
              activityTracker.addActivity('create_payment_voucher', `Created payment voucher ${pvData.docno}`, {
                amount: functionArgs.docamt
              });
              break;

            case 'update_payment_voucher':
              const updatedPV = await api.updatePaymentVoucher(functionArgs.dockey, functionArgs);
              toolResult = {
                success: true,
                data: updatedPV,
                message: `Updated payment voucher ${updatedPV.docno || `dockey ${functionArgs.dockey}`}`
              };
              activityTracker.addActivity('update_payment_voucher', `Updated payment voucher`, {
                dockey: functionArgs.dockey
              });
              break;

            case 'delete_payment_voucher':
              await api.deletePaymentVoucher(functionArgs.dockey);
              toolResult = {
                success: true,
                message: `Deleted payment voucher with dockey ${functionArgs.dockey}`
              };
              activityTracker.addActivity('delete_payment_voucher', `Deleted payment voucher`, {
                dockey: functionArgs.dockey
              });
              break;

            case 'create_official_receipt':
              const orData = await api.createOfficialReceipt(functionArgs);
              toolResult = {
                success: true,
                data: orData,
                message: `Created official receipt ${orData.docno} for RM ${parseFloat(orData.docamt).toFixed(2)}`
              };
              activityTracker.addActivity('create_official_receipt', `Created official receipt ${orData.docno}`, {
                customer: functionArgs.code,
                amount: functionArgs.docamt
              });
              break;

            case 'update_official_receipt':
              const updatedOR = await api.updateOfficialReceipt(functionArgs.dockey, functionArgs);
              toolResult = {
                success: true,
                data: updatedOR,
                message: `Updated official receipt ${updatedOR.docno || `dockey ${functionArgs.dockey}`}`
              };
              activityTracker.addActivity('update_official_receipt', `Updated official receipt`, {
                dockey: functionArgs.dockey
              });
              break;

            case 'delete_official_receipt':
              await api.deleteOfficialReceipt(functionArgs.dockey);
              toolResult = {
                success: true,
                message: `Deleted official receipt with dockey ${functionArgs.dockey}`
              };
              activityTracker.addActivity('delete_official_receipt', `Deleted official receipt`, {
                dockey: functionArgs.dockey
              });
              break;

            default:
              toolResult = {
                success: false,
                error: `Unknown function: ${functionName}`
              };
          }
        } catch (error) {
          console.error(`Tool execution error:`, error);
          toolResult = {
            success: false,
            error: error.message
          };
          activityTracker.addActivity('error', `Failed to execute ${functionName}`, {
            error: error.message
          }, 'error');
        }

        toolResults.push({
          tool_call_id: toolCall.id,
          role: 'tool',
          content: JSON.stringify(toolResult)
        });
        allToolResults.push(toolResult);
      }

      // Build assistant message with tool_calls
      const assistantMessage = {
        role: 'assistant',
        content: currentResponse.content
      };

      if (currentResponse.toolCalls && currentResponse.toolCalls.length > 0) {
        assistantMessage.tool_calls = currentResponse.toolCalls;
      }

      // Add assistant message and tool results to conversation
      currentMessages = [
        ...currentMessages,
        assistantMessage,
        ...toolResults
      ];

      // Call GLM API again to get next response
      currentResponse = await glmClient.chat(currentMessages, tools);

      if (!currentResponse.success) {
        console.error('Follow-up API call failed:', currentResponse.error);
        break;
      }
    }

    // After all tool calls are done, return the final response
    if (allToolResults.length > 0) {
      activityTracker.addActivity('chat', 'Chat message with tool execution processed', {
        toolCount: allToolResults.length
      });

      return res.json({
        success: true,
        response: currentResponse.content,
        toolResults: allToolResults
      });
    }

    // Regular chat response without tools
    activityTracker.addActivity('chat', 'Chat message processed');

    res.json({
      success: true,
      response: response.content
    });

  } catch (error) {
    console.error('Chat endpoint error:', error);
    activityTracker.addActivity('error', 'Chat processing failed', {
      error: error.message
    }, 'error');

    res.status(500).json({
      error: 'Failed to process chat message',
      message: error.message
    });
  }
});

/**
 * Get recent activities
 */
app.get('/api/activities', (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 20;
    const activities = activityTracker.getRecentActivities(limit);

    res.json({
      success: true,
      activities: activities.map(a => activityTracker.formatActivity(a)),
      statistics: activityTracker.getStatistics()
    });
  } catch (error) {
    console.error('Get activities error:', error);
    res.status(500).json({
      error: 'Failed to retrieve activities',
      message: error.message
    });
  }
});

/**
 * Clear activities
 */
app.delete('/api/activities', (req, res) => {
  try {
    activityTracker.clearActivities();
    res.json({
      success: true,
      message: 'Activities cleared'
    });
  } catch (error) {
    res.status(500).json({
      error: 'Failed to clear activities',
      message: error.message
    });
  }
});

// Start server
app.listen(PORT, () => {
  console.log('\n========================================');
  console.log('SQL Accounting Dashboard Server');
  console.log('========================================');
  console.log(`Server running on http://localhost:${PORT}`);
  console.log('API Base URL: https://api.sql.my');
  console.log(`Service: ${process.env.API_SERVICE || 'execute-api'}`);
  console.log(`Region: ${process.env.API_REGION || 'ap-southeast-1'}`);
  console.log('========================================\n');
});

export default app;
