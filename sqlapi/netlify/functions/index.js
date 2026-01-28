const api = require('./src/api/sqlApiClient.cjs');
const glmClient = require('./src/api/glmClient.cjs');

exports.handler = async (event, context) => {
  // Handle OPTIONS for CORS
  if (event.httpMethod === 'OPTIONS') {
    return {
      statusCode: 200,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS'
      },
      body: ''
    };
  }

  const path = event.path.replace('/.netlify/functions/index', '').replace('/api', '');
  const queryParams = event.queryStringParameters || {};

  // Parse body for POST requests
  let body = null;
  if (event.body && (event.httpMethod === 'POST' || event.httpMethod === 'PUT')) {
    try {
      body = JSON.parse(event.body);
    } catch (e) {
      return {
        statusCode: 400,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*'
        },
        body: JSON.stringify({ error: 'Invalid JSON body' })
      };
    }
  }

  console.log('Method:', event.httpMethod);
  console.log('Path:', path);

  try {
    let result;

    // Handle POST /api/chat endpoint
    if (event.httpMethod === 'POST' && path.includes('/chat')) {
      const { message, conversationHistory = [] } = body || {};

      if (!message || typeof message !== 'string') {
        return {
          statusCode: 400,
          headers: {
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': '*'
          },
          body: JSON.stringify({
            error: 'Message is required',
            message: 'Please provide a valid message'
          })
        };
      }

      console.log('\n=== Chat Request ===');
      console.log('Message:', message);
      console.log('GLM_API_KEY:', process.env.GLM_API_KEY ? 'SET' : 'NOT SET');

      // Check if GLM API key is configured
      if (!process.env.GLM_API_KEY) {
        console.error('GLM_API_KEY not set in environment variables');
        return {
          statusCode: 200,
          headers: {
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': '*'
          },
          body: JSON.stringify({
            success: true,
            response: `Hello! I received your message: "${message}"

I'm a simplified version of the AI assistant. To enable the full GLM AI chat, please add the GLM_API_KEY environment variable in your Netlify dashboard.

For now, I can help you understand what's available:
- View your sales invoices, quotations, purchase orders
- Check customers, suppliers, and stock items
- View account receivables and financial summaries

Just ask me to show you any of these, and I'll do my best to help!`,
            fallback: true
          })
        };
      }

      try {
        // Build messages array
        const messages = [
          {
            role: 'system',
            content: glmClient.getSystemPrompt()
          },
          ...conversationHistory.slice(-10),
          {
            role: 'user',
            content: message
          }
        ];

        // Define tools for function calling (simplified set for Netlify)
        const tools = [
          {
            type: 'function',
            function: {
              name: 'get_customers',
              description: 'Get list of customers with their codes and names',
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
              name: 'get_invoices',
              description: 'Get list of sales invoices',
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
              name: 'get_stock_items',
              description: 'Get list of stock items/products',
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
              description: 'Get list of suppliers with their codes and names',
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
              name: 'get_payment_vouchers',
              description: 'Get list of payment vouchers',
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
              description: 'Get list of official receipts',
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

        // Call GLM API with timeout (increased to 20 seconds)
        const response = await Promise.race([
          glmClient.chat(messages, tools),
          new Promise((_, reject) =>
            setTimeout(() => reject(new Error('GLM API timeout after 20 seconds')), 20000)
          )
        ]);

        if (!response.success) {
          throw new Error(response.error || 'GLM API call failed');
        }

        // Handle tool calls
        let currentMessages = messages;
        let currentResponse = response;
        let allToolResults = [];
        let maxIterations = 3; // Reduced for Netlify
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
                case 'get_customers':
                  const customerLimit = Math.min(functionArgs.limit || 50, 20);
                  const customers = await api.getCustomers(0, customerLimit);
                  toolResult = {
                    success: true,
                    data: customers.data?.slice(0, 10).map(c => ({
                      code: c.code,
                      name: c.companyname
                    })) || [],
                    message: `Found ${customers.data?.length || 0} customers.`
                  };
                  break;

                case 'get_quotations':
                  const quotations = await api.getSalesQuotations(0, Math.min(functionArgs.limit || 20, 10));
                  toolResult = {
                    success: true,
                    data: quotations.data?.slice(0, 5).map(q => ({
                      docno: q.docno,
                      customer: q.companyname,
                      amount: q.docamt,
                      date: q.docdate
                    })) || [],
                    message: `Found ${quotations.data?.length || 0} quotations`
                  };
                  break;

                case 'get_invoices':
                  const invoiceLimit = Math.min(functionArgs.limit || 20, 10);
                  const invoices = await api.getSalesInvoices(0, invoiceLimit);
                  toolResult = {
                    success: true,
                    data: invoices.data?.slice(0, 5).map(inv => ({
                      docno: inv.docno,
                      customer: inv.companyname,
                      amount: inv.localdocamt || inv.docamt,
                      date: inv.docdate
                    })) || [],
                    message: `Found ${invoices.data?.length || 0} invoices`
                  };
                  break;

                case 'get_stock_items':
                  const stockLimit = Math.min(functionArgs.limit || 50, 20);
                  const stockItems = await api.getStockItems(0, stockLimit);
                  toolResult = {
                    success: true,
                    data: stockItems.data?.slice(0, 10).map(item => ({
                      code: item.code,
                      description: item.description,
                      quantity: item.balsqty || 0
                    })) || [],
                    message: `Found ${stockItems.data?.length || 0} stock items`
                  };
                  break;

                case 'get_suppliers':
                  const supplierLimit = Math.min(functionArgs.limit || 50, 20);
                  const suppliers = await api.getSuppliers(0, supplierLimit);
                  toolResult = {
                    success: true,
                    data: suppliers.data?.slice(0, 10).map(s => ({
                      code: s.code,
                      name: s.companyname
                    })) || [],
                    message: `Found ${suppliers.data?.length || 0} suppliers`
                  };
                  break;

                case 'get_payment_vouchers':
                  const pvLimit = Math.min(functionArgs.limit || 20, 10);
                  const paymentVouchers = await api.getPaymentVouchers(0, pvLimit);
                  toolResult = {
                    success: true,
                    data: paymentVouchers.data?.slice(0, 5).map(pv => ({
                      docno: pv.docno,
                      date: pv.docdate,
                      amount: pv.docamt,
                      description: pv.description
                    })) || [],
                    message: `Found ${paymentVouchers.data?.length || 0} payment vouchers`
                  };
                  break;

                case 'get_official_receipts':
                  const orLimit = Math.min(functionArgs.limit || 20, 10);
                  const officialReceipts = await api.getOfficialReceipts(0, orLimit);
                  toolResult = {
                    success: true,
                    data: officialReceipts.data?.slice(0, 5).map(or => ({
                      docno: or.docno,
                      date: or.docdate,
                      amount: or.docamt,
                      customer: or.code
                    })) || [],
                    message: `Found ${officialReceipts.data?.length || 0} official receipts`
                  };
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

          // Call GLM API again with timeout (increased to 20 seconds)
          currentResponse = await Promise.race([
            glmClient.chat(currentMessages, tools),
            new Promise((_, reject) =>
              setTimeout(() => reject(new Error('GLM API timeout after 20 seconds')), 20000)
            )
          ]);

          if (!currentResponse.success) {
            console.error('Follow-up API call failed:', currentResponse.error);
            break;
          }
        }

        // Return the final response
        return {
          statusCode: 200,
          headers: {
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': '*'
          },
          body: JSON.stringify({
            success: true,
            response: currentResponse.content,
            toolResults: allToolResults
          })
        };
      } catch (error) {
        console.error('Chat processing error:', error);
        // Return a helpful error response instead of 500
        return {
          statusCode: 200,
          headers: {
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': '*'
          },
          body: JSON.stringify({
            success: true,
            response: `I apologize, but I encountered an error: ${error.message}

The AI chat feature is experiencing issues. This could be due to:
- High demand on the GLM API service
- Network connectivity issues
- Serverless function timeout

Please try again in a moment. For reliable access to all features, consider using the local development server with \`npm start\`.`,
            error: true,
            errorMessage: error.message
          })
        };
      }
    }

    // Route based on path (GET requests)
    if (event.httpMethod !== 'GET') {
      return {
        statusCode: 405,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*'
        },
        body: JSON.stringify({ error: 'Method not allowed' })
      };
    }

    if (path.includes('/bank-balance')) {
      result = await api.getBankBalance();
    } else if (path.includes('/account-receivables')) {
      result = await api.getAccountReceivables();
    } else if (path.includes('/financial-summary')) {
      result = await api.getFinancialSummary();
    } else if (path.includes('/sales-invoices')) {
      const offset = parseInt(queryParams.offset) || 0;
      const limit = parseInt(queryParams.limit) || 100;
      result = await api.getSalesInvoices(offset, limit);
    } else if (path.includes('/sales-invoice-detail')) {
      const docno = queryParams.docno;
      result = await api.getSalesInvoiceDetail(docno);
    } else if (path.includes('/purchase-invoices')) {
      const piOffset = parseInt(queryParams.offset) || 0;
      const piLimit = parseInt(queryParams.limit) || 50;
      result = await api.getPurchaseInvoices(piOffset, piLimit);
    } else if (path.includes('/customers')) {
      const custOffset = parseInt(queryParams.offset) || 0;
      const custLimit = parseInt(queryParams.limit) || 50;
      result = await api.getCustomers(custOffset, custLimit);
    } else if (path.includes('/stock-items')) {
      const stockOffset = parseInt(queryParams.offset) || 0;
      const stockLimit = parseInt(queryParams.limit) || 20;
      result = await api.getStockItems(stockOffset, stockLimit);
    } else if (path.includes('/journal-entries')) {
      const jeOffset = parseInt(queryParams.offset) || 0;
      const jeLimit = parseInt(queryParams.limit) || 50;
      result = await api.getJournalEntries(jeOffset, jeLimit);
    } else if (path.includes('/payment-vouchers')) {
      const pvOffset = parseInt(queryParams.offset) || 0;
      const pvLimit = parseInt(queryParams.limit) || 20;
      result = await api.getPaymentVouchers(pvOffset, pvLimit);
    } else if (path.includes('/official-receipts')) {
      const orOffset = parseInt(queryParams.offset) || 0;
      const orLimit = parseInt(queryParams.limit) || 20;
      result = await api.getOfficialReceipts(orOffset, orLimit);
    } else if (path.includes('/customer-payments')) {
      const cpOffset = parseInt(queryParams.offset) || 0;
      const cpLimit = parseInt(queryParams.limit) || 10;
      result = await api.getCustomerPayments(cpOffset, cpLimit);
    } else if (path.includes('/quotations')) {
      const qtOffset = parseInt(queryParams.offset) || 0;
      const qtLimit = parseInt(queryParams.limit) || 20;
      result = await api.getSalesQuotations(qtOffset, qtLimit);
    } else if (path.includes('/delivery-orders')) {
      const doOffset = parseInt(queryParams.offset) || 0;
      const doLimit = parseInt(queryParams.limit) || 20;
      result = await api.getDeliveryOrders(doOffset, doLimit);
    } else if (path.includes('/purchase-orders')) {
      const poOffset = parseInt(queryParams.offset) || 0;
      const poLimit = parseInt(queryParams.limit) || 20;
      result = await api.getPurchaseOrders(poOffset, poLimit);
    } else if (path.includes('/suppliers')) {
      const supOffset = parseInt(queryParams.offset) || 0;
      const supLimit = parseInt(queryParams.limit) || 50;
      result = await api.getSuppliers(supOffset, supLimit);
    } else if (path.includes('/sales-orders')) {
      const soOffset = parseInt(queryParams.offset) || 0;
      const soLimit = parseInt(queryParams.limit) || 20;
      result = await api.getSalesOrders(soOffset, soLimit);
    } else if (path.includes('/version')) {
      result = await api.getVersion();
    } else if (path.includes('/activities')) {
      result = {
        success: true,
        activities: [],
        statistics: { total: 0 }
      };
    } else {
      return {
        statusCode: 404,
        headers: {
          'Access-Control-Allow-Origin': '*'
        },
        body: JSON.stringify({ error: 'Not found', path: path })
      };
    }

    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*'
      },
      body: JSON.stringify(result)
    };

  } catch (error) {
    console.error('Function error:', error);
    return {
      statusCode: 500,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*'
      },
      body: JSON.stringify({
        error: 'Internal server error',
        message: error.message,
        stack: error.stack
      })
    };
  }
};
