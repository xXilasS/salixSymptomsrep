# 🚀 Salix SOP System - Railway Deployment Guide

## 📋 Prerequisites

1. **GitHub Account** (for code hosting)
2. **MongoDB Atlas Account** (free tier available) OR **Local MongoDB** (for development)
3. **Railway Account** (for full-stack hosting)

## 🌐 Deployment Steps

### Step 1: Setup MongoDB Atlas (Database)

1. Go to [MongoDB Atlas](https://www.mongodb.com/atlas)
2. Create a free account and cluster
3. Create a database user with read/write permissions
4. Whitelist all IP addresses (0.0.0.0/0) for development
5. Get your connection string (looks like: `mongodb+srv://username:password@cluster.mongodb.net/`)

### Step 2: Deploy Full-Stack App to Railway

1. Go to [Railway](https://railway.app)
2. Sign up with GitHub
3. Click "New Project" → "Deploy from GitHub repo"
4. Select your repository (Railway will auto-detect the full-stack setup)
5. Add environment variables:
   ```
   NODE_ENV=production
   MONGODB_URI=your-mongodb-atlas-connection-string
   JWT_SECRET=your-super-secure-jwt-secret-key-here-make-it-long-and-random
   JWT_EXPIRES_IN=24h
   ALLOWED_ORIGINS=https://your-app.railway.app
   PORT=3000
   ```
6. Railway will automatically:
   - Build the frontend
   - Serve static files from the backend
   - Handle routing for SPA
7. Deploy and note your Railway URL (e.g., `https://your-app.railway.app`)

### Step 3: Setup Custom Domain (Optional)

1. In Railway dashboard → Settings → Domains
2. Add custom domain (e.g., `sop.salixsystem.com`)
3. Update DNS records as instructed
4. Update ALLOWED_ORIGINS environment variable with your custom domain

## 🔧 Environment Variables Reference

### Railway Production Environment
```bash
NODE_ENV=production
PORT=3000
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/salix-sop
JWT_SECRET=your-super-secure-jwt-secret-key-here-make-it-long-and-random
JWT_EXPIRES_IN=24h
ALLOWED_ORIGINS=https://your-app.railway.app
BCRYPT_ROUNDS=12
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
```

### Local Development (.env)
```bash
NODE_ENV=development
PORT=3001
MONGODB_URI=mongodb://localhost:27017/salix-sop-local
JWT_SECRET=dev-jwt-secret-key-change-in-production-12345
JWT_EXPIRES_IN=7d
ALLOWED_ORIGINS=http://localhost:3000,http://localhost:5173,http://localhost:5174
```

## 🧪 Testing Your Deployment

1. **Health Check**: Visit `https://your-app.railway.app/health`
2. **Application**: Visit `https://your-app.railway.app`
3. **Login**: Use admin credentials:
   - Email: `admin@salixsystem.com`
   - Password: `admin123`

## 🔒 Security Checklist

- [ ] Strong JWT secrets (32+ characters)
- [ ] CORS properly configured
- [ ] MongoDB Atlas IP whitelist configured
- [ ] HTTPS enabled (automatic with Railway)
- [ ] Environment variables secured
- [ ] No sensitive data in code

## 📊 Monitoring & Maintenance

### Health Monitoring
- Application health: `https://your-app.railway.app/health`
- Monitor uptime with services like UptimeRobot

### Database Monitoring
- MongoDB Atlas provides built-in monitoring
- Set up alerts for connection issues

### Performance Monitoring
- Railway provides comprehensive analytics dashboard
- Monitor both frontend and backend performance in one place

## 🚨 Troubleshooting

### Common Issues:

1. **CORS Errors**
   - Check ALLOWED_ORIGINS environment variable
   - Ensure your domain is included

2. **Database Connection Issues**
   - Verify MongoDB Atlas connection string
   - Check IP whitelist settings

3. **Authentication Issues**
   - Verify JWT secrets are set
   - Check token expiration settings

4. **Build Failures**
   - Check Node.js version compatibility
   - Verify all dependencies are installed

5. **Static File Issues**
   - Ensure frontend build is successful
   - Check Railway build logs

## 📞 Support

For deployment issues:
1. Check the logs in Railway dashboard
2. Verify all environment variables are set
3. Test health endpoints
4. Check CORS configuration

## 🎯 Production URLs

Once deployed, share these URLs with your team:

- **Application**: `https://your-app.railway.app`
- **Health Check**: `https://your-app.railway.app/health`
- **Demo Login**: 
  - Email: `admin@salixsystem.com`
  - Password: `admin123`

## 🔄 Continuous Deployment

Railway automatically deploys when you push to your main branch:

1. Make changes to your code
2. Commit and push to GitHub
3. Railway automatically builds and deploys
4. Check deployment status in Railway dashboard

## 💰 Cost Estimation

- **MongoDB Atlas**: Free tier (512MB storage)
- **Railway**: Free tier ($5 credit monthly)
- **Total**: $0/month for small usage

## 🎉 Next Steps

After deployment:
1. Test all functionality
2. Share URLs with stakeholders
3. Set up monitoring alerts
4. Plan for scaling if needed
5. Consider custom domain setup
