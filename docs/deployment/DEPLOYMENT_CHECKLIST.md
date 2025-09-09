# 📋 Deployment Checklist

## Before Deployment

- [ ] Code is committed to GitHub
- [ ] All tests pass locally
- [ ] Environment variables are configured
- [ ] MongoDB Atlas cluster is set up
- [ ] JWT secrets are generated (32+ characters)

## MongoDB Atlas Setup

- [ ] Create MongoDB Atlas account
- [ ] Create cluster (free tier)
- [ ] Create database user
- [ ] Whitelist IP addresses (0.0.0.0/0 for development)
- [ ] Get connection string

## Railway (Backend) Setup

- [ ] Create Railway account
- [ ] Connect GitHub repository
- [ ] Set root directory to `backend`
- [ ] Configure environment variables
- [ ] Deploy and test health endpoint

## Railway (Full-Stack) Setup

- [ ] Create Railway account
- [ ] Connect GitHub repository
- [ ] Set root directory to `frontend`
- [ ] Configure environment variables
- [ ] Deploy and test application

## Post-Deployment

- [ ] Test login functionality
- [ ] Test SOP creation and submission
- [ ] Test reports generation
- [ ] Verify all features work
- [ ] Share URLs with stakeholders

## URLs to Test

- Application: https://your-app.railway.app
- Backend Health: https://your-api.railway.app/health
- Login: admin@albionmeatlocker.com / admin123
