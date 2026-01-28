# Netlify Deployment Guide

This application is configured for Netlify deployment with serverless functions.

## Environment Variables

Add these environment variables in your Netlify dashboard:

1. Go to: https://app.netlify.com/sites/your-site/settings/deploys
2. Add the following environment variables:

```
SQL_ACCESS_KEY=your_access_key_here
SQL_HOST=api.sql.my
SQL_SERVICE=sqlaccount
SQL_REGION=ap-southeast-5
SQL_SECRET_KEY=your_secret_key_here
```

## Deployment Steps

1. **Push to GitHub** (already done)
2. **Connect to Netlify**:
   - Go to https://app.netlify.com
   - Click "Add new site" → "Import an existing project"
   - Select GitHub
   - Choose your repository: `Lisaluvme/sql-api`

3. **Configure Build Settings**:
   - Build command: (leave empty)
   - Publish directory: `public`
   - Functions directory: `netlify/functions`

4. **Add Environment Variables** (see above)

5. **Deploy!**

## Local Development

To run locally with Netlify CLI:

```bash
npm install -g netlify-cli
netlify dev
```

Or use the original Node.js server:

```bash
npm start
```

## How It Works

- **Frontend**: Static HTML/CSS/JS in `public/`
- **Backend**: Serverless functions in `netlify/functions/`
- **API Routes**: All `/api/*` requests are redirected to `/.netlify/functions/api/*`
- **Authentication**: API credentials stored in Netlify environment variables
