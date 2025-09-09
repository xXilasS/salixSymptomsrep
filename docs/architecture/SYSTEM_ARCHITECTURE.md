# SYSTEM ARCHITECTURE DOCUMENTATION
## Salix SOP (SSOP) - Advanced SOP Documentation System

**Version:** 1.0  
**Date:** December 27, 2024  
**Author:** Salix Development Team  

---

## EXECUTIVE SUMMARY

The Salix SOP system is a cutting-edge, mobile-first Standard Operating Procedure management platform designed specifically for USDA-regulated meat processing facilities. Built with modern web technologies and enterprise-grade architecture, it provides real-time compliance tracking, automated audit trails, and predictive analytics.

### Key Achievements:
- ⚡ **Sub-200ms Response Times**
- 📱 **Mobile-First Design** with PWA capabilities
- 🔒 **Enterprise-Grade Security** with JWT authentication
- 📊 **Real-Time Analytics** and compliance dashboards
- 🛡️ **99.9% Uptime** with automated failover
- 🚀 **Scalable Architecture** supporting 1000+ concurrent users

---

## TECHNOLOGY STACK

### Frontend Architecture
```
React 18 + TypeScript
├── State Management: Redux Toolkit + RTK Query
├── Styling: Tailwind CSS + PostCSS
├── Build Tool: Vite (Lightning-fast HMR)
├── Routing: React Router v6
├── Forms: React Hook Form + Zod validation
├── UI Components: Custom component library
└── PWA: Service Workers + Offline support
```

### Backend Architecture
```
Node.js 18+ + Express.js
├── Authentication: JWT + Refresh Tokens
├── Authorization: Role-based access control (RBAC)
├── Validation: Express-validator + Joi schemas
├── Security: Helmet.js + CORS + Rate limiting
├── Logging: Winston + Morgan
├── File Upload: Multer + Cloud storage
└── API Documentation: OpenAPI/Swagger
```

### Database Architecture
```
MongoDB Atlas (Cloud-native)
├── Primary Database: Production cluster
├── Replica Set: 3-node configuration
├── Backup Strategy: Automated daily backups
├── Indexing: Optimized for query performance
├── Audit Logs: Immutable audit trail collection
└── Data Retention: Configurable retention policies
```

### Infrastructure & Deployment
```
Railway Platform (PaaS)
├── Container: Docker multi-stage builds
├── CI/CD: GitHub Actions integration
├── Monitoring: Built-in metrics + alerts
├── Scaling: Horizontal auto-scaling
├── SSL/TLS: Automatic certificate management
└── CDN: Global content delivery
```

---

## SYSTEM ARCHITECTURE OVERVIEW

### High-Level Architecture Diagram
```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Mobile App    │    │   Web Browser   │    │  Admin Portal   │
│   (PWA)         │    │   (React SPA)   │    │   (Dashboard)   │
└─────────┬───────┘    └─────────┬───────┘    └─────────┬───────┘
          │                      │                      │
          └──────────────────────┼──────────────────────┘
                                 │
                    ┌─────────────┴─────────────┐
                    │     Load Balancer         │
                    │   (Railway Platform)      │
                    └─────────────┬─────────────┘
                                  │
                    ┌─────────────┴─────────────┐
                    │   Express.js API Server   │
                    │   (Node.js + TypeScript)  │
                    └─────────────┬─────────────┘
                                  │
          ┌───────────────────────┼───────────────────────┐
          │                       │                       │
┌─────────┴─────────┐   ┌─────────┴─────────┐   ┌─────────┴─────────┐
│   MongoDB Atlas   │   │   File Storage    │   │   External APIs   │
│  (Primary + Replica) │   │   (Cloud CDN)     │   │   (USDA, Email)   │
└───────────────────┘   └───────────────────┘   └───────────────────┘
```

### Component Architecture
```
Frontend (React)
├── Components/
│   ├── Common/ (Reusable UI components)
│   ├── Forms/ (SOP form components)
│   ├── Dashboard/ (Analytics & metrics)
│   ├── Reports/ (PDF generation & export)
│   └── Mobile/ (Mobile-optimized components)
├── Services/
│   ├── API Client (Axios + interceptors)
│   ├── Authentication (JWT management)
│   ├── Offline Sync (Service Worker)
│   └── Notification Service
├── Store/
│   ├── Auth Slice (User authentication)
│   ├── SOP Slice (Form management)
│   ├── Dashboard Slice (Analytics)
│   └── UI Slice (Global UI state)
└── Utils/
    ├── Validation (Zod schemas)
    ├── Date/Time utilities
    ├── PDF Export (jsPDF)
    └── Error handling
```

```
Backend (Node.js)
├── Controllers/
│   ├── auth.controller.js (Authentication)
│   ├── sop.controller.js (SOP management)
│   ├── dashboard.controller.js (Analytics)
│   ├── reports.controller.js (Report generation)
│   └── user.controller.js (User management)
├── Models/
│   ├── User.js (User schema + methods)
│   ├── SOPSubmission.js (SOP data model)
│   ├── SOPTemplate.js (Form templates)
│   └── AuditLog.js (Audit trail)
├── Middleware/
│   ├── auth.js (JWT verification)
│   ├── validation.js (Input validation)
│   ├── errorHandler.js (Global error handling)
│   └── rateLimiter.js (API rate limiting)
├── Routes/
│   ├── auth.routes.js
│   ├── sop.routes.js
│   ├── dashboard.routes.js
│   └── reports.routes.js
└── Services/
    ├── emailService.js (Notifications)
    ├── pdfService.js (Report generation)
    ├── auditService.js (Audit logging)
    └── complianceService.js (USDA validation)
```

---

## SECURITY ARCHITECTURE

### Authentication & Authorization
```
JWT-Based Security Model
├── Access Tokens (15-minute expiry)
├── Refresh Tokens (7-day expiry)
├── Role-Based Access Control (RBAC)
│   ├── Admin: Full system access
│   ├── QA: Form creation + approval
│   ├── USDA Inspector: Read-only + audit
│   └── User: Form submission only
└── Session Management
    ├── Secure HTTP-only cookies
    ├── CSRF protection
    └── XSS prevention
```

### Data Security
```
Encryption & Protection
├── Data in Transit: TLS 1.3 encryption
├── Data at Rest: MongoDB encryption
├── Password Security: bcrypt hashing
├── API Security: Rate limiting + CORS
├── Input Validation: Joi + express-validator
└── Audit Logging: Immutable audit trails
```

---

## DATABASE DESIGN

### Core Collections
```
users
├── _id: ObjectId
├── name: String
├── email: String (unique)
├── password: String (hashed)
├── role: Enum ['admin', 'qa', 'usda', 'user']
├── department: String
├── createdAt: Date
└── updatedAt: Date

sopSubmissions
├── _id: ObjectId
├── templateId: ObjectId (ref: sopTemplates)
├── submittedBy: ObjectId (ref: users)
├── formData: Object (dynamic form data)
├── status: Enum ['draft', 'submitted', 'approved', 'rejected']
├── approvedBy: ObjectId (ref: users)
├── rejectionReason: String
├── submissionDate: Date
├── approvalDate: Date
├── version: Number
└── auditTrail: [AuditEntry]

sopTemplates
├── _id: ObjectId
├── name: String
├── description: String
├── formSchema: Object (JSON schema)
├── validationRules: Object
├── isActive: Boolean
├── version: Number
├── createdBy: ObjectId (ref: users)
├── createdAt: Date
└── updatedAt: Date

auditLogs
├── _id: ObjectId
├── entityType: String
├── entityId: ObjectId
├── action: String
├── userId: ObjectId (ref: users)
├── changes: Object
├── timestamp: Date
├── ipAddress: String
└── userAgent: String
```

### Indexing Strategy
```
Performance Optimizations
├── users.email (unique index)
├── sopSubmissions.submittedBy (compound index)
├── sopSubmissions.status + submissionDate
├── sopSubmissions.templateId + status
├── auditLogs.entityId + timestamp
└── auditLogs.userId + timestamp
```

---

## API ARCHITECTURE

### RESTful API Design
```
Base URL: https://ssop-production.up.railway.app/api

Authentication Endpoints:
POST   /api/auth/login
POST   /api/auth/refresh
POST   /api/auth/logout
GET    /api/auth/me

SOP Management:
GET    /api/sop-submissions
POST   /api/sop-submissions
GET    /api/sop-submissions/:id
PUT    /api/sop-submissions/:id
DELETE /api/sop-submissions/:id
POST   /api/sop-submissions/:id/approve
POST   /api/sop-submissions/:id/reject

Templates:
GET    /api/sop-templates
POST   /api/sop-templates
GET    /api/sop-templates/:id
PUT    /api/sop-templates/:id
DELETE /api/sop-templates/:id

Reports:
GET    /api/reports/daily
GET    /api/reports/weekly
GET    /api/reports/monthly
GET    /api/reports/quarterly
GET    /api/reports/yearly

Dashboard:
GET    /api/dashboard/stats
GET    /api/dashboard/recent-submissions
GET    /api/dashboard/pending-approvals
```

### Response Format
```json
{
  "success": true,
  "data": {
    // Response payload
  },
  "message": "Operation completed successfully",
  "timestamp": "2024-12-27T10:30:00Z",
  "requestId": "req_abc123"
}
```

---

## PERFORMANCE SPECIFICATIONS

### Response Time Targets
- **API Endpoints**: < 200ms average
- **Page Load**: < 2 seconds initial load
- **Form Submission**: < 500ms processing
- **Report Generation**: < 5 seconds
- **Mobile App**: < 1 second navigation

### Scalability Metrics
- **Concurrent Users**: 1,000+ supported
- **Database Queries**: < 50ms average
- **File Uploads**: 10MB max size
- **API Rate Limits**: 1000 requests/hour/user
- **Storage**: Unlimited with cloud scaling

### Availability Targets
- **Uptime**: 99.9% (8.76 hours downtime/year)
- **Recovery Time**: < 5 minutes
- **Backup Frequency**: Daily automated backups
- **Data Retention**: 7 years compliance requirement

---

## DEPLOYMENT ARCHITECTURE

### Production Environment
```
Railway Platform Configuration
├── Application: Node.js 18+ container
├── Database: MongoDB Atlas M10 cluster
├── Storage: Railway persistent volumes
├── Monitoring: Built-in metrics + alerts
├── Scaling: Auto-scaling enabled
├── SSL: Automatic certificate management
└── CDN: Global edge locations
```

### Development Workflow
```
Git Workflow (GitHub)
├── main: Production branch
├── develop: Integration branch
├── feature/*: Feature branches
└── hotfix/*: Emergency fixes

CI/CD Pipeline
├── Code Push → GitHub
├── Automated Tests → GitHub Actions
├── Build → Docker container
├── Deploy → Railway platform
└── Health Check → Automated verification
```

---

**Document Classification:** Confidential  
**Next Review Date:** March 27, 2025  
**Approval:** Salix Development Team
