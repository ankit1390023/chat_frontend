# Deploy Frontend to Render

## Prerequisites
- A GitHub account
- Your frontend code pushed to a GitHub repository

## Step-by-Step Deployment Guide

### 1. Push Code to GitHub
If you haven't already, push your `chat_frontend_testing` folder to GitHub:
```bash
cd chat_frontend_testing
git init
git add .
git commit -m "Initial commit - Frontend ready for deployment"
git branch -M main
git remote add origin <your-github-repo-url>
git push -u origin main
```

### 2. Deploy on Render

1. **Go to Render Dashboard**
   - Visit [https://dashboard.render.com](https://dashboard.render.com)
   - Sign in or create an account

2. **Create New Web Service**
   - Click "New +" button
   - Select "Web Service"

3. **Connect Repository**
   - Connect your GitHub account if not already connected
   - Select the repository containing `chat_frontend_testing`
   - Select the branch (usually `main`)

4. **Configure Service**
   - **Name**: `chat-frontend` (or any name you prefer)
   - **Root Directory**: `chat_frontend_testing` (if your repo has the folder, otherwise leave empty)
   - **Environment**: `Node`
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
   - **Plan**: Select "Free" (or your preferred plan)

5. **Advanced Settings (Optional)**
   - You can set environment variables if needed
   - The PORT will be automatically set by Render

6. **Deploy**
   - Click "Create Web Service"
   - Render will automatically build and deploy your frontend
   - Wait for the deployment to complete (usually 2-3 minutes)

### 3. Access Your Deployed Frontend
- Once deployed, Render will provide you with a URL like: `https://chat-frontend-xxxx.onrender.com`
- Your frontend will be accessible at this URL

### 4. Test the Connection
- Open your deployed frontend URL
- The Server URL field should already be set to your backend: `https://chat-backend-3zsn.onrender.com`
- Get a JWT token from your backend and test the connection

## Local Testing (Before Deployment)

To test locally:
```bash
cd chat_frontend_testing
npm install
npm start
```

Then open `http://localhost:3001` in your browser.

## Notes
- Render's free tier may spin down after 15 minutes of inactivity
- First request after spin-down may take 30-60 seconds
- For production, consider upgrading to a paid plan for always-on service

