# AI Chatbot Assistant - GLM 4.7 Integration

## Overview

Your SQL Accounting Dashboard now includes an intelligent AI assistant powered by **GLM 4.7** (Zhipu AI's advanced language model). The chatbot can answer accounting questions and perform actions like creating documents directly through natural conversation.

## Features

### 1. Natural Language Conversations
- Ask questions about your accounts, financial reports, and business data
- Get explanations of accounting concepts and terms
- Receive insights from your dashboard data

### 2. Document Creation via Chat
The AI can create the following documents for you:
- **Sales Quotations** - Ask: "Create a quotation for customer 300-C0001 for RM 5000"
- **Sales Invoices** - Ask: "Create an invoice for 300-C0001, RM 2500, dated today"
- **Purchase Orders** - Ask: "Create a purchase order from supplier 300-A0001 for RM 10000"
- **Delivery Orders** - Ask: "Create a delivery order for customer 300-C0001"

### 3. Activity Tracking
All actions performed by the AI are tracked and displayed in the **Recent AI Activities** section, showing:
- What documents were created
- When they were created
- Status (success/error)
- Activity type with icons

## How to Use

### Access the Chatbot

1. **Open Dashboard**: http://localhost:3000/
2. **Scroll to AI Assistant section** (below Quotations)
3. **Type your question or request** in the chat input
4. **Press Enter** or click **Send**

### Quick Suggestions

Click any of the suggestion buttons for quick actions:
- **Create quotation** - Creates a sample quotation
- **Explain aging** - Explains your aging breakdown
- **Recent quotations** - Shows your recent quotations
- **What are receivables?** - Explains account receivables

### Example Conversations

**Creating a Quotation:**
```
You: Create a quotation for 300-C0001 for RM 5000

AI: I'll create a quotation for customer 300-C0001 (C ART TECHNOLOGY HUB)
    for RM 5,000.00. What date should I use?

You: Use today's date

AI: [Creates quotation QT-XXXXX]
    ✅ Successfully created quotation QT-XXXXX for RM 5,000.00
```

**Getting Information:**
```
You: Show me my recent quotations

AI: [Retrieves and displays your 5 most recent quotations]
```

**Asking Questions:**
```
You: What are account receivables?

AI: Account receivables represent the amount owed to your business
    by customers for goods or services sold on credit...
```

## Technical Details

### Files Created/Modified

**Backend:**
1. **`src/api/glmClient.js`** - GLM 4.7 API client
   - Handles authentication and API calls
   - Manages conversation context
   - Implements system prompts for accounting assistant

2. **`src/utils/activityTracker.js`** - Activity tracking system
   - Stores all AI actions
   - Provides activity statistics
   - Formats activities for display

3. **`server.js`** - Added chat endpoints:
   - `POST /api/chat` - Main chat endpoint with tool calling
   - `GET /api/activities` - Retrieve recent activities
   - `DELETE /api/activities` - Clear activity history

**Frontend:**
1. **`public/index.html`** - Added chat UI:
   - AI Assistant section with chat interface
   - Recent Activities section
   - Quick suggestion buttons

2. **`public/styles.css`** - Chat styling:
   - Modern chat interface design
   - Message bubbles with animations
   - Activity list styling
   - Responsive design

3. **`public/app.js`** - Chat functionality:
   - `sendChatMessage()` - Send messages to AI
   - `addChatMessage()` - Display messages in UI
   - `refreshActivities()` - Update activity list
   - `sendSuggestion()` - Quick action buttons

### API Integration

**GLM 4.7 API:**
```
Endpoint: https://open.bigmodel.cn/api/paas/v4
Model: glm-4-flash
Features:
- Chat completion
- Tool/function calling
- Conversation context
- Streaming support (optional)
```

**Tool Calling Functions:**
The chatbot has access to 6 tools:
1. `create_quotation` - Create sales quotations
2. `create_invoice` - Create sales invoices
3. `create_purchase_order` - Create purchase orders
4. `create_delivery_order` - Create delivery orders
5. `get_customers` - Retrieve customer list
6. `get_quotations` - Get quotation list

### Environment Configuration

Added to `.env`:
```env
GLM_API_KEY=4aa5d86d8f2f489b9a671c298b4e9941.Cnxw5RKQ6gwiNQJK
GLM_API_BASE_URL=https://open.bigmodel.cn/api/paas/v4
```

## Activity Tracking

### Activity Types

| Icon | Type | Description |
|------|------|-------------|
| 💬 | Chat | Regular conversation messages |
| 📄 | Create Quotation | Quotation created by AI |
| 🧾 | Create Invoice | Invoice created by AI |
| 🛒 | Create PO | Purchase order created |
| 🚚 | Create DO | Delivery order created |
| 📊 | View Data | Data retrieval operations |
| ⚠️ | Error | Error occurred |

### Activity Status

- ✅ Success - Operation completed successfully
- ❌ Error - Operation failed
- ⏳ Pending - Operation in progress

### Activity Details

Each activity tracks:
- Timestamp
- Type and description
- Related data (customer, amount, etc.)
- Status

## Features in Detail

### Conversation Memory
- Maintains context from last 20 messages
- Remembers previous questions and answers
- Provides coherent multi-turn conversations

### Smart Formatting
- Supports basic markdown in responses
- Bold text: **text**
- Italic text: *text*
- Code: `text`
- Line breaks preserved

### Error Handling
- Graceful error messages
- Automatic retry on failure
- User-friendly error descriptions

### Real-time Updates
- Activities update automatically after AI actions
- Refresh button to manually reload
- Clear option to reset activity history

## Usage Tips

### Best Practices

1. **Be Specific**: "Create a quotation for 300-C0001 for RM 5000" works better than "Create quotation"

2. **Use Valid Customer Codes**: The AI will ask for confirmation if you provide an invalid customer code

3. **Provide All Required Info**: When creating documents, include:
   - Customer code (format: 300-C0001)
   - Date (YYYY-MM-DD format)
   - Amount (numeric value)
   - Description (optional)

4. **Use Natural Language**: You can chat naturally:
   - "How much do my customers owe me?"
   - "What's my aging breakdown?"
   - "Create an invoice for C ART TECHNOLOGY HUB"

### Common Commands

```
"Create a quotation for 300-C0001 for RM 5000"
"Show me my recent invoices"
"What's the total of my account receivables?"
"Explain my aging report"
"Create a purchase order from 300-A0001 for RM 10000"
"Show all customers"
"Create a delivery order for 300-C0001"
```

## Troubleshooting

### AI Not Responding

**Possible Causes:**
1. Server not running
2. GLM API key invalid
3. Network connectivity issue

**Solutions:**
1. Check server is running: `curl http://localhost:3000/health`
2. Verify API key in `.env` file
3. Check browser console for errors
4. Refresh the page (Ctrl+F5)

### Activities Not Showing

**Possible Causes:**
1. No actions performed yet
2. Activity list cleared
3. API endpoint issue

**Solutions:**
1. Start a conversation with the AI
2. Ask AI to perform an action (create a document)
3. Click the Refresh button
4. Check browser console for errors

### Document Creation Fails

**Possible Causes:**
1. Invalid customer code
2. Missing required fields
3. SQL Accounting API error

**Solutions:**
1. Use valid customer codes (300-C0001, 300-C0002, etc.)
2. Provide all required information (code, date, amount)
3. Check the error message in AI response
4. Verify customer exists in your database

## Security & Privacy

- API keys stored in `.env` file (not exposed to frontend)
- Conversation history maintained in memory only (cleared on restart)
- Activities tracked locally (max 100 items)
- No data sent to third parties except GLM API

## Future Enhancements

Potential improvements:
- [ ] Persistent conversation history (database storage)
- [ ] Voice input/output
- [ ] Multi-language support
- [ ] Document templates
- [ ] Batch operations
- [ ] Advanced analytics insights
- [ ] Email notifications
- [ ] Document approval workflows

## Support

If you encounter issues:

1. **Check Server Logs**: `tail -f /tmp/server-glm.log`
2. **Verify API Key**: Ensure GLM_API_KEY is correct in `.env`
3. **Test API Directly**: `curl -X POST http://localhost:3000/api/chat`
4. **Browser Console**: Press F12 and check for errors
5. **Restart Server**: Kill and restart the Node.js server

---

**Status**: ✅ ACTIVE
**Server**: Running on http://localhost:3000
**AI Model**: GLM-4-Flash
**Last Updated**: 2026-01-24

Enjoy your AI-powered accounting assistant! 🤖📊
