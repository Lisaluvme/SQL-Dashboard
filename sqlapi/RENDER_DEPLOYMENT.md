# Render Deployment Guide

This guide will help you deploy the SQL API Backend with AI Assistant to Render.

## Prerequisites

- A GitHub account with the code pushed to a repository
- A Render account (https://render.com)
- Your SQL Accounting API credentials
- Your GLM API key from Zhipu AI

## Quick Deployment Steps

### 1. Push Code to GitHub

Make sure your code is pushed to GitHub:
```bash
git add .
git commit -m "Add Render deployment configuration"
git push origin main
```

### 2. Create Web Service on Render

1. Go to https://dashboard.render.com
2. Click **"New +"** → **"Web Service"**
3. Connect your GitHub repository
4. Configure the service:

**Basic Settings:**
- **Name**: sql-api-backend
- **Region**: Singapore (or closest to your users)
- **Branch**: main
- **Runtime**: Node
- **Build Command**: `npm install`
- **Start Command**: `npm start`

**Environment Variables** (add these in the "Environment" section):

```
NODE_ENV=production
PORT=3000
API_ACCESS_KEY=your_api_access_key
API_SECRET_KEY=your_api_secret_key
API_BASE_URL=https://api.sql.my
API_SERVICE=sqlaccount
API_REGION=ap-southeast-5
GLM_API_KEY=your_glm_api_key
GLM_API_BASE_URL=https://open.bigmodel.cn/api/paas/v4
```

5. Click **"Create Web Service"**

### 3. Wait for Deployment

Render will:
- Build your application
- Install dependencies
- Start the server

This typically takes 2-5 minutes.

### 4. Get Your Service URL

Once deployed, Render will provide a URL like:
```
https://sql-api-backend.onrender.com
```

## API Endpoints

Your backend will be available at:

### AI Chat Endpoint
```
POST https://your-service.onrender.com/api/chat
Content-Type: application/json

{
  "message": "Show me the latest invoices",
  "conversationHistory": []
}
```

### Other Endpoints
- `GET /api/bank-balance` - Get bank balance
- `GET /api/account-receivables` - Get account receivables
- `GET /api/financial-summary` - Get financial summary
- `GET /api/sales-invoices` - Get sales invoices
- `GET /api/customers` - Get customers
- `GET /api/suppliers` - Get suppliers
- `GET /api/stock-items` - Get stock items
- `GET /api/quotations` - Get quotations
- `GET /api/payment-vouchers` - Get payment vouchers
- `GET /api/official-receipts` - Get official receipts

## Environment Variables

Get your API credentials:

### SQL Accounting API
- Contact SQL.com.my for API access
- You'll receive: `API_ACCESS_KEY` and `API_SECRET_KEY`

### GLM API (Zhipu AI)
- Visit: https://open.bigmodel.cn/
- Sign up and create an API key
- Copy the key in format: `id.secret`

## Troubleshooting

### Service Won't Start
- Check the logs in Render dashboard
- Ensure all environment variables are set correctly
- Verify the GLM API key format is correct

### Timeout Errors
- The backend now uses optimized settings (glm-4-flash model)
- Timeout increased to 20 seconds
- If still timing out, check Render's plan limits

### GLM API Errors
- Verify your API key is valid
- Check you have sufficient credits/tokens
- Ensure the API base URL is correct

### Connection Issues
- Check that your SQL Accounting API credentials are valid
- Verify the API region matches your account

## Monitoring

- View logs in Render dashboard
- Monitor resource usage
- Set up alerts for errors

## Cost

**Render Free Tier:**
- 750 hours/month (enough for one service)
- 512MB RAM
- Shared CPU
- Limited bandwidth

**Render Starter ($7/month):**
- Better performance
- More RAM
- Faster builds
- No cold starts

## Next Steps

1. **Test your deployment**:
   ```bash
   curl -X POST https://your-service.onrender.com/api/chat \
     -H "Content-Type: application/json" \
     -d '{"message": "Hello", "conversationHistory": []}'
   ```

2. **Connect your frontend**:
   - Update your frontend API base URL
   - Point it to your new Render backend

3. **Set up custom domain** (optional):
   - Configure in Render dashboard
   - Update DNS records

## Support

For issues:
- Check Render logs: https://dashboard.render.com
- Review this guide
- Check GLM API status: https://open.bigmodel.cn/
