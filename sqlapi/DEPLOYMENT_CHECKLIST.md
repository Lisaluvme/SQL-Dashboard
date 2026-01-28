# 🚀 Quick Deployment Checklist for Netlify

## ✅ Before You Deploy

1. **Test Locally First**
   ```bash
   cd sqlapi
   npm start
   ```
   Then open http://localhost:3000 in your browser to verify everything works.

2. **Check Git Repository**
   ```bash
   git status
   git add .
   git commit -m "Fix Netlify deployment with proper serverless functions"
   git push origin Local-api-backend
   ```

3. **Verify Environment Variables are Set in Netlify Dashboard**
   - Go to: Netlify Dashboard → Your Site → Settings → Environment Variables
   - Add ALL variables from your `.env` file:

   ```
   API_ACCESS_KEY=53638dc6c7b9ca1c643df5233680c327.sql.my/ACCOUNTAPI
   API_SECRET_KEY=a8d10a36bcfe3d33d9d6bb2ffb0daa9ce3712e10188b845a505fb6708135ce04
   API_BASE_URL=https://api.sql.my
   API_SERVICE=sqlaccount
   API_REGION=ap-southeast-5
   GLM_API_KEY=08fa6601867547f083f42428fd5b40ff.yNcbUH9PjdIZlDp8
   GLM_API_BASE_URL=https://open.bigmodel.cn/api/paas/v4
   ```

## 📤 Deploying to Netlify

### Step 1: Connect Your GitHub Repository to Netlify
1. Log in to https://app.netlify.com/
2. Click "Add new site" → "Import an existing project"
3. Select "Deploy with GitHub"
4. Authorize Netlify to access your GitHub
5. Select your repository
6. Select the branch: `Local-api-backend`

### Step 2: Configure Build Settings
In Netlify's build settings:
- **Build command**: (Leave empty)
- **Publish directory**: `public`
- **Functions directory**: `netlify/functions`

### Step 3: Deploy
Click "Deploy Site"

Netlify will:
1. Build your site
2. Package the serverless functions
3. Deploy everything to CDN

## 🔍 Post-Deployment Checks

After deployment completes:

1. **Check the deployed URL**
   - Visit your Netlify URL
   - The dashboard should load
   - Check browser console for any errors

2. **Test API Endpoints**
   - Open browser DevTools (F12)
   - Go to Network tab
   - Check these requests:
     - `/api/version` - Should return API version
     - `/api/bank-balance` - Should return balance data
     - `/api/sales-invoices` - Should return invoices

3. **Check Function Logs**
   - Go to Netlify Dashboard → Functions
   - Click on the `index` function
   - View logs to see if there are any errors

## 🐛 Troubleshooting

### All API Calls Return 500 Errors
**Problem**: Environment variables not set
**Solution**: Add them in Netlify Dashboard → Site Settings → Environment Variables

### "Not Found" Errors
**Problem**: Function not properly deployed
**Solution**:
1. Check that `netlify/functions/index.js` exists
2. Check that `netlify/functions/package.json` has `axios` dependency
3. Redeploy

### CORS Errors
**Problem**: CORS headers missing
**Solution**: The function already includes CORS headers. If you still see errors, check that your frontend is calling the correct URL.

### Functions Return "module not found"
**Problem**: Dependencies not bundled
**Solution**: Make sure `netlify/functions/package.json` includes `axios` as a dependency

## 📊 Monitoring

- **View logs**: Netlify Dashboard → Functions → index function
- **View deployments**: Netlify Dashboard → Deploys
- **Analytics**: Netlify Dashboard → Analytics (available on paid plans)

## 🎯 Success Indicators

You'll know deployment is successful when:
- ✅ Dashboard loads without errors
- ✅ Bank balance displays correctly
- ✅ Sales invoices appear in the table
- ✅ No 500 errors in browser console
- ✅ All charts and metrics display properly

## 📞 Need Help?

- Netlify Docs: https://docs.netlify.com/
- Serverless Functions: https://docs.netlify.com/functions/overview/
- Environment Variables: https://docs.netlify.com/site-configuration/variables/

---

**Important**: Never commit `.env` file with real API keys to Git!
