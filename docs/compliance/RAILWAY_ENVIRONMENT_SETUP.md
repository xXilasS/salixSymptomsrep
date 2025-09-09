# 🚀 Railway Environment Variables Setup

## CRITICAL: Set these in Railway Dashboard

Go to: https://railway.app → Your Project → Variables Tab

## 📋 Copy-Paste These Variables:

### Database Configuration
```
MONGODB_URI=mongodb+srv://railway-user:W3xj7OjLghRuTWAD@salix-production.zo75fbg.mongodb.net/?retryWrites=true&w=majority&appName=salix-production
```

### Environment
```
NODE_ENV=production
PORT=3000
```

### JWT Security
```
JWT_SECRET=salix-sop-production-jwt-secret-2025-ultra-secure-key-for-railway-deployment-v2
JWT_REFRESH_SECRET=salix-sop-refresh-token-secret-2025-ultra-secure-refresh-key-v2
JWT_EXPIRES_IN=24h
JWT_REFRESH_EXPIRES_IN=7d
```

### CORS Configuration
```
ALLOWED_ORIGINS=https://salix-sop-system-production-c0b2.up.railway.app
```

### Security Settings
```
BCRYPT_ROUNDS=12
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
```

### Optional (for enhanced features)
```
LOG_LEVEL=info
ENABLE_API_DOCS=true
MAX_FILE_SIZE=10485760
```

## 🎯 After Adding Variables:

1. Click "Deploy" in Railway
2. Wait 2-3 minutes for deployment
3. Test login at: https://salix-sop-system-production-c0b2.up.railway.app
4. Check health: https://salix-sop-system-production-c0b2.up.railway.app/api/health

## 🔐 Test Credentials:

- **Admin**: admin@salix.com / admin123
- **QA**: john@salix.com / password123  
- **Manager**: jane@salix.com / password123

## ✅ Success Indicators:

- Health check shows `"database":"connected"`
- Login works without 500 errors
- Beautiful Waves background loads
- Dashboard shows real data

---

**This will fix the 500 login errors and connect your database!** 🚀
