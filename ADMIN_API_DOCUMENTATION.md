# Admin API Documentation

This document describes all the admin API endpoints for the CBT (Computer-Based Test) system.

## Base URL
```
http://localhost:5010/admin
```

## Authentication
Most endpoints require authentication using JWT tokens. Include the token in the Authorization header:
```
Authorization: Bearer <your_jwt_token>
```

## Admin Roles and Permissions

### Roles:
- **superadmin**: Full access to all features
- **examadmin**: Can manage exams, candidates, and view reports
- **proctor**: Can monitor live exams and view reports

### Permissions:
- **manageCandidates**: Create, read, update, delete candidates
- **manageExams**: Create, read, update, delete exams
- **viewReports**: Access to dashboard statistics and reports
- **monitorLive**: Monitor live exam sessions

---

## 1. Authentication Endpoints

### 1.1 Bootstrap Admin (First Time Setup)
**Endpoint:** `POST /admin/bootstrap`

**Description:** Create the first superadmin account when no admins exist in the system

**Request Body:**
```json
{
  "name": "Super Admin",
  "email": "superadmin@example.com",
  "password": "SuperAdmin123",
  "role": "superadmin"
}
```

**Response:**
```json
{
  "status": true,
  "message": "First superadmin account created successfully",
  "data": {
    "_id": "superadmin_id",
    "name": "Super Admin",
    "email": "superadmin@example.com",
    "role": "superadmin",
    "permissions": {
      "manageCandidates": true,
      "manageExams": true,
      "viewReports": true,
      "monitorLive": false
    }
  }
}
```

**Status Codes:**
- `201`: Superadmin created successfully
- `400`: Validation errors
- `409`: Email already exists
- `500`: Internal server error

**Note:** This endpoint only works when no admin accounts exist in the system.

---

### 1.2 Debug Database State
**Endpoint:** `GET /admin/debug`

**Description:** Check the current state of admin accounts in the database

**Response:**
```json
{
  "status": true,
  "message": "Database state",
  "data": {
    "totalAdmins": 0,
    "isFirstAdmin": true,
    "timestamp": "2024-01-01T00:00:00.000Z"
  }
}
```

---

### 1.3 Reset Admin Collection (Testing Only)
**Endpoint:** `DELETE /admin/reset`

**Description:** Clear all admin accounts for testing purposes

**Response:**
```json
{
  "status": true,
  "message": "All admins cleared for testing",
  "data": {
    "deletedCount": 2,
    "timestamp": "2024-01-01T00:00:00.000Z"
  }
}
```

**Warning:** This endpoint deletes ALL admin accounts. Use only for testing!

---

### 1.4 Admin Login
**Endpoint:** `POST /admin/login`

**Description:** Authenticate admin user and get JWT token

**Request Body:**
```json
{
  "email": "admin@example.com",
  "password": "Admin123"
}
```

**Response:**
```json
{
  "status": true,
  "message": "Admin login successful",
  "data": {
    "admin": {
      "_id": "admin_id",
      "name": "Admin Name",
      "email": "admin@example.com",
      "role": "examadmin",
      "permissions": {
        "manageCandidates": true,
        "manageExams": true,
        "viewReports": true,
        "monitorLive": false
      }
    },
    "token": "jwt_token_here"
  }
}
```

**Status Codes:**
- `200`: Login successful
- `400`: Missing email/password or invalid email format
- `401`: Invalid credentials
- `500`: Internal server error

---

### 1.5 Admin Registration (Super Admin Only)
**Endpoint:** `POST /admin/register`

**Description:** Create a new admin account (requires superadmin role)

**Headers:** `Authorization: Bearer <superadmin_token>`

**Note:** The first admin account can be created without authentication and will automatically be assigned the superadmin role.

**Request Body:**
```json
{
  "name": "New Admin",
  "email": "newadmin@example.com",
  "password": "Admin123",
  "role": "examadmin",
  "permissions": {
    "manageCandidates": true,
    "manageExams": true,
    "viewReports": true,
    "monitorLive": false
  }
}
```

**Response:**
```json
{
  "status": true,
  "message": "Admin created successfully",
  "data": {
    "_id": "new_admin_id",
    "name": "New Admin",
    "email": "newadmin@example.com",
    "role": "examadmin",
    "permissions": {
      "manageCandidates": true,
      "manageExams": true,
      "viewReports": true,
      "monitorLive": false
    }
  }
}
```

**Status Codes:**
- `201`: Admin created successfully
- `400`: Validation errors
- `401`: Unauthorized (no token)
- `403`: Forbidden (not superadmin)
- `409`: Email already exists
- `500`: Internal server error

---

## 2. Admin Management Endpoints

### 2.1 Get All Admins
**Endpoint:** `GET /admin`

**Description:** Retrieve all admin accounts with pagination and filtering

**Headers:** `Authorization: Bearer <admin_token>`

**Query Parameters:**
- `page` (optional): Page number (default: 1)
- `limit` (optional): Items per page (default: 10)
- `role` (optional): Filter by role (superadmin, examadmin, proctor)
- `search` (optional): Search by name or email

**Example Request:**
```
GET /admin?page=1&limit=5&role=examadmin&search=admin
```

**Response:**
```json
{
  "status": true,
  "message": "Admins retrieved successfully",
  "data": {
    "admins": [
      {
        "_id": "admin_id",
        "name": "Admin Name",
        "email": "admin@example.com",
        "role": "examadmin",
        "permissions": {...},
        "createdAt": "2024-01-01T00:00:00.000Z"
      }
    ],
    "pagination": {
      "currentPage": 1,
      "totalPages": 2,
      "totalAdmins": 8,
      "hasNextPage": true,
      "hasPrevPage": false
    }
  }
}
```

**Status Codes:**
- `200`: Admins retrieved successfully
- `401`: Unauthorized
- `403`: Insufficient permissions
- `500`: Internal server error

---

### 2.2 Get Admin by ID
**Endpoint:** `GET /admin/:adminId`

**Description:** Retrieve a specific admin by ID

**Headers:** `Authorization: Bearer <admin_token>`

**Response:**
```json
{
  "status": true,
  "message": "Admin retrieved successfully",
  "data": {
    "_id": "admin_id",
    "name": "Admin Name",
    "email": "admin@example.com",
    "role": "examadmin",
    "permissions": {...},
    "createdAt": "2024-01-01T00:00:00.000Z"
  }
}
```

**Status Codes:**
- `200`: Admin retrieved successfully
- `400`: Invalid admin ID format
- `401`: Unauthorized
- `403`: Insufficient permissions
- `404`: Admin not found
- `500`: Internal server error

---

### 2.3 Update Admin
**Endpoint:** `PUT /admin/:adminId`

**Description:** Update an admin account (requires examadmin or superadmin role)

**Headers:** `Authorization: Bearer <admin_token>`

**Request Body:**
```json
{
  "name": "Updated Admin Name",
  "email": "updated@example.com",
  "role": "proctor"
}
```

**Response:**
```json
{
  "status": true,
  "message": "Admin updated successfully",
  "data": {
    "_id": "admin_id",
    "name": "Updated Admin Name",
    "email": "updated@example.com",
    "role": "proctor",
    "permissions": {...}
  }
}
```

**Status Codes:**
- `200`: Admin updated successfully
- `400`: Validation errors or invalid admin ID
- `401`: Unauthorized
- `403`: Insufficient permissions
- `404`: Admin not found
- `409`: Email already exists
- `500`: Internal server error

---

### 2.4 Delete Admin
**Endpoint:** `DELETE /admin/:adminId`

**Description:** Delete an admin account (requires superadmin role, cannot delete superadmin)

**Headers:** `Authorization: Bearer <superadmin_token>`

**Response:**
```json
{
  "status": true,
  "message": "Admin deleted successfully"
}
```

**Status Codes:**
- `200`: Admin deleted successfully
- `400`: Invalid admin ID format
- `401`: Unauthorized
- `403`: Forbidden (not superadmin or trying to delete superadmin)
- `404`: Admin not found
- `500`: Internal server error

---

## 3. Dashboard Endpoints

### 3.1 Get Dashboard Statistics
**Endpoint:** `GET /admin/dashboard/stats`

**Description:** Get comprehensive dashboard statistics

**Headers:** `Authorization: Bearer <admin_token>`

**Response:**
```json
{
  "status": true,
  "message": "Admin dashboard statistics retrieved successfully",
  "data": {
    "overview": {
      "totalCandidates": 150,
      "totalExams": 25,
      "totalQuestions": 500,
      "totalAdmins": 8
    },
    "candidateStatus": {
      "pending": 45,
      "inProgress": 30,
      "completed": 60,
      "disqualified": 15
    },
    "recentActivity": {
      "candidates": 12,
      "exams": 3
    },
    "adminRoles": {
      "superadmin": 1,
      "examadmin": 4,
      "proctor": 3
    }
  }
}
```

**Status Codes:**
- `200`: Statistics retrieved successfully
- `401`: Unauthorized
- `403`: Insufficient permissions
- `500`: Internal server error

---

## 4. Profile Management Endpoints

### 4.1 Get Admin Profile
**Endpoint:** `GET /admin/profile/me`

**Description:** Get current admin's profile information

**Headers:** `Authorization: Bearer <admin_token>`

**Response:**
```json
{
  "status": true,
  "message": "Admin profile retrieved successfully",
  "data": {
    "_id": "admin_id",
    "name": "Admin Name",
    "email": "admin@example.com",
    "role": "examadmin",
    "permissions": {...},
    "profileImg": "profile_image_url",
    "createdAt": "2024-01-01T00:00:00.000Z"
  }
}
```

**Status Codes:**
- `200`: Profile retrieved successfully
- `401`: Unauthorized
- `404`: Admin not found
- `500`: Internal server error

---

### 4.2 Update Admin Profile
**Endpoint:** `PUT /admin/profile/me`

**Description:** Update current admin's profile information

**Headers:** `Authorization: Bearer <admin_token>`

**Request Body:**
```json
{
  "name": "New Name",
  "email": "newemail@example.com",
  "password": "NewPassword123",
  "profileImg": "new_profile_image_url"
}
```

**Response:**
```json
{
  "status": true,
  "message": "Admin profile updated successfully",
  "data": {
    "_id": "admin_id",
    "name": "New Name",
    "email": "newemail@example.com",
    "role": "examadmin",
    "permissions": {...},
    "profileImg": "new_profile_image_url"
  }
}
```

**Status Codes:**
- `200`: Profile updated successfully
- `400`: Validation errors
- `401`: Unauthorized
- `409`: Email already exists
- `500`: Internal server error

---

## 5. Candidate Management Endpoints (Admin Only)

### 5.1 Create Candidate
**Endpoint:** `POST /admin/candidates`

**Description:** Create a new candidate account (requires manageCandidates permission)

**Headers:** `Authorization: Bearer <admin_token>`

**Request Body:**
```json
{
  "name": "Candidate Name",
  "email": "candidate@example.com",
  "password": "Candidate123",
  "rollNumber": "C001",
  "exam": "exam_id_here"
}
```

**Response:**
```json
{
  "status": true,
  "message": "Candidate created successfully by admin",
  "data": {
    "_id": "candidate_id",
    "name": "Candidate Name",
    "email": "candidate@example.com",
    "rollNumber": "C001",
    "status": "pending",
    "exam": "exam_id_here",
    "createdAt": "2024-01-01T00:00:00.000Z"
  }
}
```

**Status Codes:**
- `201`: Candidate created successfully
- `400`: Validation errors
- `401`: Unauthorized
- `403`: Insufficient permissions
- `409`: Email or roll number already exists
- `500`: Internal server error

---

### 5.2 Get All Candidates
**Endpoint:** `GET /admin/candidates`

**Description:** Retrieve all candidates with pagination and filtering (requires manageCandidates permission)

**Headers:** `Authorization: Bearer <admin_token>`

**Query Parameters:**
- `page` (optional): Page number (default: 1)
- `limit` (optional): Items per page (default: 10)
- `status` (optional): Filter by status (pending, in-progress, completed, disqualified)
- `search` (optional): Search by name, email, or roll number
- `exam` (optional): Filter by exam ID

**Example Request:**
```
GET /admin/candidates?page=1&limit=5&status=pending&search=john
```

**Response:**
```json
{
  "status": true,
  "message": "Candidates retrieved successfully by admin",
  "data": {
    "candidates": [
      {
        "_id": "candidate_id",
        "name": "John Doe",
        "email": "john@example.com",
        "rollNumber": "C001",
        "status": "pending",
        "exam": {
          "_id": "exam_id",
          "title": "Mathematics Exam",
          "duration": 120
        },
        "createdAt": "2024-01-01T00:00:00.000Z"
      }
    ],
    "pagination": {
      "currentPage": 1,
      "totalPages": 3,
      "totalCandidates": 25,
      "hasNextPage": true,
      "hasPrevPage": false
    }
  }
}
```

**Status Codes:**
- `200`: Candidates retrieved successfully
- `400`: Invalid query parameters
- `401`: Unauthorized
- `403`: Insufficient permissions
- `500`: Internal server error

---

### 5.3 Update Candidate
**Endpoint:** `PUT /admin/candidates/:candidateId`

**Description:** Update a candidate account (requires manageCandidates permission)

**Headers:** `Authorization: Bearer <admin_token>`

**Request Body:**
```json
{
  "name": "Updated Name",
  "email": "updated@example.com",
  "status": "in-progress",
  "exam": "new_exam_id"
}
```

**Response:**
```json
{
  "status": true,
  "message": "Candidate updated successfully by admin",
  "data": {
    "_id": "candidate_id",
    "name": "Updated Name",
    "email": "updated@example.com",
    "rollNumber": "C001",
    "status": "in-progress",
    "exam": {
      "_id": "new_exam_id",
      "title": "New Exam",
      "duration": 90
    }
  }
}
```

**Status Codes:**
- `200`: Candidate updated successfully
- `400`: Validation errors or invalid candidate ID
- `401`: Unauthorized
- `403`: Insufficient permissions
- `404`: Candidate not found
- `409`: Email or roll number already exists
- `500`: Internal server error

---

### 5.4 Delete Candidate
**Endpoint:** `DELETE /admin/candidates/:candidateId`

**Description:** Delete a candidate account (requires manageCandidates permission)

**Headers:** `Authorization: Bearer <admin_token>`

**Response:**
```json
{
  "status": true,
  "message": "Candidate deleted successfully by admin"
}
```

**Status Codes:**
- `200`: Candidate deleted successfully
- `400`: Invalid candidate ID format
- `401`: Unauthorized
- `403`: Insufficient permissions
- `404`: Candidate not found
- `500`: Internal server error

---

## 6. Error Responses

All endpoints return consistent error responses:

```json
{
  "status": false,
  "message": "Error description",
  "error": "Detailed error message (in development)"
}
```

## 7. Validation Rules

### Password Requirements:
- 8-15 characters
- At least one digit
- At least one uppercase letter
- At least one lowercase letter

### Email Requirements:
- Valid email format
- Must be unique

### Name Requirements:
- Only letters and spaces allowed
- Cannot be empty

### Role Requirements:
- Must be one of: superadmin, examadmin, proctor

## 8. Rate Limiting

Currently, no rate limiting is implemented. Consider implementing rate limiting for production use.

## 9. Security Notes

- All sensitive endpoints require JWT authentication
- Passwords are hashed using bcrypt
- Role-based access control is enforced
- Input validation is performed on all endpoints
- JWT tokens expire after 24 hours

## 10. Testing

You can test these endpoints using tools like:
- Postman
- Insomnia
- cURL
- Thunder Client (VS Code extension)

Remember to:
1. First login to get a JWT token
2. Include the token in the Authorization header for protected endpoints
3. Test with different admin roles to verify permission restrictions

