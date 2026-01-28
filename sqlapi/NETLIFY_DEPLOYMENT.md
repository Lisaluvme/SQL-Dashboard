# Netlify Deployment Guide

## Prerequisites
1. Netlify account (https://www.netlify.com/)
2. GitHub repository with your code
3. SQL Accounting API credentials

## Environment Variables

You MUST set these environment variables in your Netlify dashboard:

### How to Set Environment Variables in Netlify:
1. Go to your Netlify dashboard
2. Select your site
3. Go to **Site Settings** > **Environment Variables**
4. Add the following variables:

```
API_ACCESS_KEY=53638dc6c7b9ca1c643df5233680c327.sql.my/ACCOUNTAPI
API_SECRET_KEY=a8d10a36bcfe3d33d9d6bb2ffb0daa9ce3712e10188b845a505fb6708135ce04
API_BASE_URL=https://api.sql.my
API_SERVICE=sqlaccount
API_REGION=ap-southeast-5

# Optional: GLM API for AI chatbot
GLM_API_KEY=08fa6601867547f083f42428fd5b40ff.yNcbUH9PjdIZlDp8
GLM_API_BASE_URL=https://open.bigmodel.cn/api/paas/v4
```

**IMPORTANT**: Never commit your actual API keys to Git! The .env file is in .gitignore for this reason.

## Deployment Steps

### Option 1: Deploy via GitHub (Recommended)
1. Push your code to GitHub
2. In Netlify, click "New Site from Git"
3. Select your repository
4. Configure build settings:
   - **Build command**: (leave empty - no build needed for functions)
   - **Publish directory**: `public`
   - **Functions directory**: `netlify/functions`
5. Click "Deploy Site"

### Option 2: Deploy via Netlify CLI
```bash
# Install Netlify CLI
npm install -g netlify-cli

# Login to Netlify
netlify login

# Deploy
cd sqlapi
netlify deploy --prod
```

## Troubleshooting

### 500 Errors on API Endpoints
If you see 500 errors:
1. Check Netlify function logs in the dashboard
2. Verify all environment variables are set correctly
3. Make sure the function files are in the correct location
4. Check that dependencies are installed

### CORS Errors
The functions include CORS headers. If you still see CORS errors, check that:
- Your frontend is making requests to the correct URL
- The Access-Control-Allow-Origin header is set correctly

### Environment Variables Not Loading
1. Make sure you set them in Netlify dashboard, not just locally
2. Redeploy your site after adding/changing environment variables
3. Check the variable names match exactly (case-sensitive)

## Local Testing

To test Netlify functions locally:

```bash
# Install Netlify CLI
npm install -g netlify-cli

# Start local development server
netlify dev
```

This will serve your static files and functions at http://localhost:8888

## File Structure

```
sqlapi/
├── public/              # Static frontend files
├── netlify/
│   └── functions/       # Netlify serverless functions
│       ├── index.js     # Main function handler
│       ├── package.json # Function dependencies
│       └── src/
│           └── api/
│               └── sqlApiClient.cjs  # API client (CommonJS)
├── netlify.toml         # Netlify configuration
└── server.js            # Local development server
```

## Important Notes

1. **server.js is for local development only** - Netlify uses the functions in `netlify/functions/`
2. **Environment variables** - Set in Netlify dashboard, not in code
3. **CommonJS modules** - Netlify functions use `.cjs` extension and `require()`
4. **Cold starts** - First request may be slow while Netlify spins up the function

## Monitoring

- View function logs in Netlify Dashboard > Functions > Your function
- Monitor usage in Netlify Dashboard > Functions
- Check deployment status in Netlify Dashboard > Deploys
