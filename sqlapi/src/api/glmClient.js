import dotenv from 'dotenv';

dotenv.config();

const GLM_API_KEY = process.env.GLM_API_KEY;
const GLM_API_BASE_URL = process.env.GLM_API_BASE_URL || 'https://open.bigmodel.cn/api/paas/v4';

/**
 * GLM Flash Chat Client
 * Handles communication with Zhipu AI GLM API
 */
class GLMClient {
  /**
   * Send chat message to GLM Flash
   * @param {Array} messages - Chat messages array
   * @param {Array} tools - Optional tools/functions for the AI to call
   * @param {Object} options - Additional options (temperature, max_tokens, etc.)
   */
  async chat(messages, tools = null, options = {}) {
    try {
      // Use glm-4.7-flash for fast responses (free tier model)
      const defaultModel = 'glm-4.7-flash';

      const requestBody = {
        model: options.model || defaultModel,
        messages: messages.map(msg => {
          const mappedMsg = {
            role: msg.role,
            content: msg.content
          };
          // Preserve tool_calls for assistant messages (required for multi-turn function calling)
          if (msg.tool_calls) {
            mappedMsg.tool_calls = msg.tool_calls;
          }
          // Preserve tool_call_id for tool response messages
          if (msg.tool_call_id) {
            mappedMsg.tool_call_id = msg.tool_call_id;
          }
          return mappedMsg;
        }),
        temperature: options.temperature || 0.5,
        top_p: options.top_p || 0.9,
        max_tokens: options.max_tokens || 2048,
        stream: false
      };

      // Add tools if provided
      if (tools && tools.length > 0) {
        requestBody.tools = tools;
        requestBody.tool_choice = 'auto';
      }

      console.log('=== GLM API Request ===');
      console.log('URL:', GLM_API_BASE_URL + '/chat/completions');
      console.log('Model:', requestBody.model);
      console.log('Messages:', messages.length);
      console.log('Tools:', tools ? tools.length : 0);

      // Log message structure
      requestBody.messages.forEach((msg, i) => {
        console.log(`Message ${i}: role=${msg.role}, has_tool_calls=${!!msg.tool_calls}, has_tool_call_id=${!!msg.tool_call_id}`);
        if (msg.tool_calls) {
          console.log(`  - tool_calls: ${msg.tool_calls.length} calls`);
        }
      });

      const response = await fetch(`${GLM_API_BASE_URL}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${GLM_API_KEY}`
        },
        body: JSON.stringify(requestBody)
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`GLM API error: ${response.status} - ${errorText}`);
      }

      const data = await response.json();

      console.log('=== GLM API Response ===');
      console.log('Choices:', data.choices?.length || 0);

      // Log if response has tool calls
      const responseChoice = data.choices?.[0];
      if (responseChoice?.message?.tool_calls) {
        console.log('Has tool_calls:', responseChoice.message.tool_calls.length);
        responseChoice.message.tool_calls.forEach(tc => {
          console.log(`  - ${tc.function.name}`);
        });
      } else {
        console.log('No tool_calls in response');
        console.log('Response content:', responseChoice?.message?.content?.substring(0, 100));
      }

      return {
        success: true,
        content: data.choices?.[0]?.message?.content || '',
        toolCalls: data.choices?.[0]?.message?.tool_calls || null,
        usage: data.usage || null
      };

    } catch (error) {
      console.error('GLM API Error:', error.message);
      return {
        success: false,
        error: error.message,
        content: 'Sorry, I\'m having trouble connecting. Please try again later.'
      };
    }
  }

  /**
   * Create system prompt for accounting assistant
   */
  getSystemPrompt() {
    return `You are an AI accounting assistant for a SQL Accounting system. Your role is to help users with:

1. **Answering Questions**:
   - Explain accounting concepts
   - Help understand account receivables, aging reports, financial summaries
   - Provide insights from the dashboard data
   - Explain invoice, quotation, purchase order, receipt, and voucher processes

2. **CRUD Operations** (Create, Read, Update, Delete):

   **CREATE (POST)** - Create new documents:
   - Sales Quotations: Ask for customer code, date, amount, description
   - Sales Invoices: Ask for customer code, date, amount, description
   - Purchase Orders: Ask for supplier code, date, amount, description
   - Delivery Orders: Ask for customer code, date, description
   - Payment Vouchers: Ask for date, amount, description/payee
   - Official Receipts: Ask for customer code, date, amount, description

   **READ (GET)** - Retrieve documents:
   - get_quotations, get_invoices, get_purchase_orders, get_delivery_orders
   - get_payment_vouchers, get_official_receipts, get_stock_items
   - get_customers, get_suppliers

   **UPDATE (PUT)** - Modify existing documents:
   - update_quotation, update_invoice, update_purchase_order, update_delivery_order
   - update_payment_voucher, update_official_receipt
   - Requires: dockey (document internal ID) + fields to update
   - Common fields: code, docdate, docamt, description

   **DELETE (DEL)** - Remove documents:
   - delete_quotation, delete_invoice, delete_purchase_order, delete_delivery_order
   - delete_payment_voucher, delete_official_receipt
   - Requires: dockey (document internal ID)
   - WARNING: Deletion cannot be undone! Always warn the user before deleting.

3. **Guidelines**:
   - Be concise and helpful
   - Ask for missing required information
   - For UPDATE/DELETE: Always ask for the dockey (document internal ID)
   - Confirm details before creating/updating/deleting documents
   - Warn users before DELETE operations
   - Use professional but friendly tone
   - Format currency as "RM X,XXX.XX"
   - Format dates as "YYYY-MM-DD"

When you need to perform an operation, use the appropriate tool function. Always explain what you're doing before taking action.`;
  }
}

export default new GLMClient();
