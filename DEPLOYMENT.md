# Deployment Guide for Render

This guide will help you deploy both the backend (FastAPI) and frontend (Next.js) to Render.

## Prerequisites

1. A Render account (sign up at https://render.com)
2. GitHub repository connected to Render
3. Environment variables ready (see below)

## Step 1: Set Up Environment Variables

### Backend Environment Variables

In Render dashboard, for the **backend service**, add these environment variables:

- `MONGODB_URI` - Your MongoDB connection string
- `MONGODB_DB_NAME` - Database name (default: `lyzr-enterprise`)
- `NANGO_SECRET_KEY` - Your Nango secret key
- `NANGO_BASE_URL` - Your Nango base URL
- `OPENAI_API_KEY` - Your OpenAI API key for embeddings
- `VOYAGE_API_KEY` - Your Voyage AI API key for reranking
- `FRONTEND_URL` - Your Render frontend URL (e.g., `https://lyzr-enterprise-search-frontend.onrender.com`)

### Frontend Environment Variables

In Render dashboard, for the **frontend service**, add these environment variables:

- `NEXT_PUBLIC_API_URL` - Will be automatically set from backend service URL
- `NEXT_PUBLIC_DEFAULT_ORG_ID` - Your default organization ID (optional)
- `MONGODB_URI` - MongoDB connection string (for Next.js API routes)
- `NODE_ENV` - Set to `production`

## Step 2: Deploy via Render Dashboard

### Option A: Using render.yaml (Recommended)

1. Go to your Render dashboard
2. Click "New" → "Blueprint"
3. Connect your GitHub repository
4. Render will automatically detect `render.yaml` and create both services
5. Add environment variables in the dashboard for each service
6. Deploy!

### Option B: Manual Setup

#### Backend Service

1. Go to Render dashboard → "New" → "Web Service"
2. Connect your GitHub repository
3. Configure:
   - **Name**: `lyzr-enterprise-search-backend`
   - **Environment**: `Python 3`
   - **Build Command**: `pip install -r backend/requirements.txt`
   - **Start Command**: `cd backend && uvicorn main:app --host 0.0.0.0 --port $PORT`
   - **Root Directory**: Leave empty (or set to repository root)
4. Add environment variables (see above)
5. Click "Create Web Service"

#### Frontend Service

1. Go to Render dashboard → "New" → "Web Service"
2. Connect your GitHub repository
3. Configure:
   - **Name**: `lyzr-enterprise-search-frontend`
   - **Environment**: `Node`
   - **Build Command**: `cd lyzr-boilerplate && npm install && npm run build`
   - **Start Command**: `cd lyzr-boilerplate && npm start`
   - **Root Directory**: Leave empty
4. Add environment variables:
   - `NEXT_PUBLIC_API_URL`: Use the backend service URL (e.g., `https://lyzr-enterprise-search-backend.onrender.com`)
   - Other variables as listed above
5. Click "Create Web Service"

## Step 3: Update CORS Settings

After deployment, update the `FRONTEND_URL` environment variable in the backend service to match your frontend URL. This ensures CORS works correctly.

## Step 4: Verify Deployment

1. Check backend health: `https://your-backend-url.onrender.com/docs` (FastAPI docs)
2. Check frontend: `https://your-frontend-url.onrender.com`
3. Test the connection between frontend and backend

## Troubleshooting

### Backend Issues

- **Port binding**: Render automatically sets `$PORT`, make sure your start command uses it
- **Database connection**: Verify `MONGODB_URI` is correct and accessible from Render
- **CORS errors**: Make sure `FRONTEND_URL` is set correctly in backend environment variables

### Frontend Issues

- **Build errors**: Check Node.js version compatibility (Next.js 15 requires Node 18+)
- **API connection**: Verify `NEXT_PUBLIC_API_URL` points to your backend service
- **Environment variables**: Make sure all `NEXT_PUBLIC_*` variables are set (they're needed at build time)

## Notes

- Render free tier services spin down after 15 minutes of inactivity
- First request after spin-down may take 30-60 seconds
- Consider upgrading to paid plan for always-on services
- Monitor logs in Render dashboard for debugging
