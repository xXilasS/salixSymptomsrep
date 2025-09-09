# API DOCUMENTATION
## Salix SOP (SSOP) - RESTful API Reference

**Version:** 1.0  
**Base URL:** `https://ssop-production.up.railway.app/api`  
**Date:** December 27, 2024  

---

## AUTHENTICATION

### Overview
The Salix SOP API uses JWT (JSON Web Tokens) for authentication. All protected endpoints require a valid JWT token in the Authorization header.

### Authentication Flow
```
1. POST /api/auth/login → Receive access + refresh tokens
2. Include access token in subsequent requests
3. Use refresh token to get new access token when expired
4. POST /api/auth/logout to invalidate tokens
```

### Headers Required
```http
Authorization: Bearer <access_token>
Content-Type: application/json
```

---

## AUTHENTICATION ENDPOINTS

### POST /api/auth/login
**Description:** Authenticate user and receive JWT tokens

**Request Body:**
```json
{
  "email": "admin@albionmeatlocker.com",
  "password": "admin123"
}
```

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "user": {
      "_id": "68328a895bffc90d17ff3350",
      "name": "Admin User",
      "email": "admin@albionmeatlocker.com",
      "role": "admin",
      "department": "Management"
    },
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  },
  "message": "Login successful"
}
```

**Error Responses:**
```json
// 401 Unauthorized
{
  "success": false,
  "message": "Invalid email or password"
}

// 400 Bad Request
{
  "success": false,
  "message": "Email and password are required"
}
```

### POST /api/auth/refresh
**Description:** Refresh access token using refresh token

**Request Body:**
```json
{
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

### GET /api/auth/me
**Description:** Get current user information

**Headers:** `Authorization: Bearer <token>`

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "_id": "68328a895bffc90d17ff3350",
    "name": "Admin User",
    "email": "admin@albionmeatlocker.com",
    "role": "admin",
    "department": "Management",
    "createdAt": "2024-12-01T10:00:00Z"
  }
}
```

### POST /api/auth/logout
**Description:** Logout user and invalidate tokens

**Headers:** `Authorization: Bearer <token>`

**Response (200 OK):**
```json
{
  "success": true,
  "message": "Logout successful"
}
```

---

## SOP SUBMISSION ENDPOINTS

### GET /api/sop-submissions
**Description:** Get list of SOP submissions (filtered by user role)

**Headers:** `Authorization: Bearer <token>`

**Query Parameters:**
- `status` (optional): Filter by status (draft, submitted, approved, rejected)
- `templateId` (optional): Filter by template ID
- `page` (optional): Page number (default: 1)
- `limit` (optional): Items per page (default: 10)
- `startDate` (optional): Filter from date (ISO 8601)
- `endDate` (optional): Filter to date (ISO 8601)

**Example Request:**
```http
GET /api/sop-submissions?status=approved&page=1&limit=20
```

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "submissions": [
      {
        "_id": "64a1b2c3d4e5f6789012345",
        "templateId": "68328a895bffc90d17ff3356",
        "templateName": "SOP Check 1",
        "submittedBy": {
          "_id": "68328a895bffc90d17ff3350",
          "name": "John Doe",
          "email": "john@example.com"
        },
        "status": "approved",
        "submissionDate": "2024-12-27T08:30:00Z",
        "approvalDate": "2024-12-27T10:15:00Z",
        "approvedBy": {
          "_id": "68328a895bffc90d17ff3351",
          "name": "Jane Smith"
        },
        "formData": {
          "date": "2024-12-27",
          "shift": "morning",
          "temperature": "38°F",
          "checkedBy": "John Doe"
        }
      }
    ],
    "pagination": {
      "currentPage": 1,
      "totalPages": 5,
      "totalItems": 47,
      "itemsPerPage": 10
    }
  }
}
```

### POST /api/sop-submissions
**Description:** Create new SOP submission

**Headers:** `Authorization: Bearer <token>`

**Request Body:**
```json
{
  "templateId": "68328a895bffc90d17ff3356",
  "formData": {
    "date": "2024-12-27",
    "shift": "morning",
    "temperature": "38°F",
    "checkedBy": "John Doe",
    "notes": "All systems normal"
  },
  "status": "draft"
}
```

**Response (201 Created):**
```json
{
  "success": true,
  "data": {
    "_id": "64a1b2c3d4e5f6789012346",
    "templateId": "68328a895bffc90d17ff3356",
    "submittedBy": "68328a895bffc90d17ff3350",
    "status": "draft",
    "formData": {
      "date": "2024-12-27",
      "shift": "morning",
      "temperature": "38°F",
      "checkedBy": "John Doe",
      "notes": "All systems normal"
    },
    "createdAt": "2024-12-27T09:00:00Z",
    "updatedAt": "2024-12-27T09:00:00Z"
  },
  "message": "SOP submission created successfully"
}
```

### GET /api/sop-submissions/:id
**Description:** Get specific SOP submission by ID

**Headers:** `Authorization: Bearer <token>`

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "_id": "64a1b2c3d4e5f6789012345",
    "templateId": "68328a895bffc90d17ff3356",
    "templateName": "SOP Check 1",
    "submittedBy": {
      "_id": "68328a895bffc90d17ff3350",
      "name": "John Doe",
      "email": "john@example.com"
    },
    "status": "approved",
    "formData": {
      "date": "2024-12-27",
      "shift": "morning",
      "temperature": "38°F",
      "checkedBy": "John Doe"
    },
    "submissionDate": "2024-12-27T08:30:00Z",
    "approvalDate": "2024-12-27T10:15:00Z",
    "auditTrail": [
      {
        "action": "created",
        "timestamp": "2024-12-27T08:30:00Z",
        "userId": "68328a895bffc90d17ff3350",
        "userName": "John Doe"
      },
      {
        "action": "approved",
        "timestamp": "2024-12-27T10:15:00Z",
        "userId": "68328a895bffc90d17ff3351",
        "userName": "Jane Smith"
      }
    ]
  }
}
```

### PUT /api/sop-submissions/:id
**Description:** Update SOP submission (only drafts can be updated)

**Headers:** `Authorization: Bearer <token>`

**Request Body:**
```json
{
  "formData": {
    "date": "2024-12-27",
    "shift": "afternoon",
    "temperature": "39°F",
    "checkedBy": "John Doe",
    "notes": "Temperature slightly elevated"
  }
}
```

### POST /api/sop-submissions/:id/submit
**Description:** Submit draft SOP for review

**Headers:** `Authorization: Bearer <token>`

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "_id": "64a1b2c3d4e5f6789012346",
    "status": "submitted",
    "submissionDate": "2024-12-27T09:30:00Z"
  },
  "message": "SOP submitted for review"
}
```

### POST /api/sop-submissions/:id/approve
**Description:** Approve SOP submission (Admin/QA only)

**Headers:** `Authorization: Bearer <token>`

**Request Body:**
```json
{
  "comments": "All requirements met. Approved."
}
```

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "_id": "64a1b2c3d4e5f6789012346",
    "status": "approved",
    "approvalDate": "2024-12-27T10:30:00Z",
    "approvedBy": "68328a895bffc90d17ff3351"
  },
  "message": "SOP submission approved"
}
```

### POST /api/sop-submissions/:id/reject
**Description:** Reject SOP submission (Admin/QA only)

**Headers:** `Authorization: Bearer <token>`

**Request Body:**
```json
{
  "reason": "Temperature reading appears incorrect. Please verify and resubmit.",
  "comments": "Check calibration of thermometer."
}
```

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "_id": "64a1b2c3d4e5f6789012346",
    "status": "rejected",
    "rejectionDate": "2024-12-27T10:30:00Z",
    "rejectedBy": "68328a895bffc90d17ff3351",
    "rejectionReason": "Temperature reading appears incorrect. Please verify and resubmit."
  },
  "message": "SOP submission rejected"
}
```

---

## SOP TEMPLATE ENDPOINTS

### GET /api/sop-templates
**Description:** Get list of available SOP templates

**Headers:** `Authorization: Bearer <token>`

**Response (200 OK):**
```json
{
  "success": true,
  "data": [
    {
      "_id": "68328a895bffc90d17ff3356",
      "name": "SOP Check 1",
      "description": "Daily operational checklist for meat processing",
      "version": 1,
      "isActive": true,
      "formSchema": {
        "fields": [
          {
            "name": "date",
            "type": "date",
            "label": "Date",
            "required": true
          },
          {
            "name": "shift",
            "type": "select",
            "label": "Shift",
            "options": ["morning", "afternoon", "night"],
            "required": true
          }
        ]
      },
      "createdAt": "2024-12-01T10:00:00Z"
    }
  ]
}
```

### GET /api/sop-templates/:id
**Description:** Get specific SOP template by ID

**Headers:** `Authorization: Bearer <token>`

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "_id": "68328a895bffc90d17ff3356",
    "name": "SOP Check 1",
    "description": "Daily operational checklist for meat processing",
    "version": 1,
    "isActive": true,
    "formSchema": {
      "fields": [
        {
          "name": "date",
          "type": "date",
          "label": "Date",
          "required": true,
          "validation": {
            "max": "today"
          }
        },
        {
          "name": "shift",
          "type": "select",
          "label": "Shift",
          "options": ["morning", "afternoon", "night"],
          "required": true
        },
        {
          "name": "temperature",
          "type": "text",
          "label": "Cooler Temperature",
          "required": true,
          "validation": {
            "pattern": "^\\d+°F$"
          }
        }
      ]
    },
    "validationRules": {
      "temperature": {
        "min": 32,
        "max": 40,
        "unit": "fahrenheit"
      }
    },
    "createdBy": "68328a895bffc90d17ff3350",
    "createdAt": "2024-12-01T10:00:00Z",
    "updatedAt": "2024-12-15T14:30:00Z"
  }
}
```

---

## DASHBOARD ENDPOINTS

### GET /api/dashboard/stats
**Description:** Get dashboard statistics

**Headers:** `Authorization: Bearer <token>`

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "totalSubmissions": 156,
    "pendingApprovals": 8,
    "approvedThisMonth": 42,
    "rejectedThisMonth": 3,
    "complianceRate": 93.3,
    "averageProcessingTime": "2.5 hours",
    "activeUsers": 12,
    "recentActivity": [
      {
        "type": "submission",
        "user": "John Doe",
        "action": "submitted SOP Check 1",
        "timestamp": "2024-12-27T09:30:00Z"
      }
    ]
  }
}
```

---

## REPORTS ENDPOINTS

### GET /api/reports/daily
**Description:** Generate daily compliance report

**Headers:** `Authorization: Bearer <token>`

**Query Parameters:**
- `date` (optional): Specific date (YYYY-MM-DD, defaults to today)

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "reportInfo": {
      "type": "daily",
      "date": "2024-12-27",
      "generatedAt": "2024-12-27T15:00:00Z",
      "generatedBy": "Admin User"
    },
    "summary": {
      "totalSubmissions": 12,
      "approved": 10,
      "rejected": 1,
      "pending": 1,
      "complianceRate": 83.3
    },
    "submissions": [
      {
        "templateName": "SOP Check 1",
        "submittedBy": "John Doe",
        "status": "approved",
        "submissionTime": "08:30:00",
        "approvalTime": "10:15:00"
      }
    ]
  }
}
```

---

## ERROR HANDLING

### Standard Error Response Format
```json
{
  "success": false,
  "message": "Error description",
  "error": "Detailed error information",
  "code": "ERROR_CODE",
  "timestamp": "2024-12-27T15:00:00Z"
}
```

### HTTP Status Codes
- `200` - Success
- `201` - Created
- `400` - Bad Request
- `401` - Unauthorized
- `403` - Forbidden
- `404` - Not Found
- `422` - Validation Error
- `500` - Internal Server Error

### Common Error Codes
- `AUTH_REQUIRED` - Authentication required
- `INVALID_TOKEN` - JWT token invalid or expired
- `INSUFFICIENT_PERMISSIONS` - User lacks required permissions
- `VALIDATION_ERROR` - Request validation failed
- `RESOURCE_NOT_FOUND` - Requested resource not found
- `DUPLICATE_ENTRY` - Resource already exists

---

## RATE LIMITING

### Limits
- **Authenticated Users**: 1000 requests per hour
- **Unauthenticated**: 100 requests per hour
- **File Uploads**: 50 requests per hour

### Headers
```http
X-RateLimit-Limit: 1000
X-RateLimit-Remaining: 999
X-RateLimit-Reset: 1640620800
```

---

**API Version:** 1.0  
**Last Updated:** December 27, 2024  
**Support:** api-support@salixsop.com
