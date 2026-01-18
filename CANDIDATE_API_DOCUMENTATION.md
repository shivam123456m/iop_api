# Candidate API Documentation

This document provides comprehensive documentation for all candidate-related API endpoints.

## Base URL
```
http://localhost:5010/candidates
```

## Authentication
All endpoints require proper authentication. Include the authorization token in the request headers:
```
Authorization: Bearer <your-token>
```

---

## 1. Create Candidate

**Endpoint:** `POST /candidates`

**Description:** Create a new candidate with validation and duplicate checking.

**Request Body:**
```json
{
  "name": "John Doe",
  "email": "john.doe@example.com",
  "password": "Password123",
  "rollNumber": "CAND001",
  "exam": "64f8a1b2c3d4e5f6a7b8c9d0"
}
```

**Response (201):**
```json
{
  "status": true,
  "message": "Candidate created successfully",
  "data": {
    "_id": "64f8a1b2c3d4e5f6a7b8c9d1",
    "name": "John Doe",
    "email": "john.doe@example.com",
    "rollNumber": "CAND001",
    "exam": "64f8a1b2c3d4e5f6a7b8c9d0",
    "status": "pending",
    "createdAt": "2024-01-15T10:30:00.000Z"
  }
}
```

**Validation Rules:**
- Name: Required, letters and spaces only
- Email: Required, valid email format, must be unique
- Password: Required, 8-15 characters, at least one digit, uppercase, and lowercase
- Roll Number: Optional, must be unique if provided
- Exam: Optional, valid ObjectId if provided

---

## 2. Get All Candidates

**Endpoint:** `GET /candidates`

**Description:** Retrieve all candidates with pagination, filtering, and search capabilities.

**Query Parameters:**
- `page` (optional): Page number (default: 1)
- `limit` (optional): Items per page (default: 10)
- `status` (optional): Filter by status (pending, in-progress, completed, disqualified)
- `search` (optional): Search in name, email, or roll number

**Example Request:**
```
GET /candidates?page=1&limit=5&status=pending&search=john
```

**Response (200):**
```json
{
  "status": true,
  "message": "Candidates retrieved successfully",
  "data": {
    "candidates": [
      {
        "_id": "64f8a1b2c3d4e5f6a7b8c9d1",
        "name": "John Doe",
        "email": "john.doe@example.com",
        "rollNumber": "CAND001",
        "status": "pending",
        "exam": {
          "_id": "64f8a1b2c3d4e5f6a7b8c9d0",
          "title": "Mathematics Exam",
          "duration": 120
        },
        "createdAt": "2024-01-15T10:30:00.000Z"
      }
    ],
    "pagination": {
      "currentPage": 1,
      "totalPages": 5,
      "totalCandidates": 50,
      "hasNextPage": true,
      "hasPrevPage": false
    }
  }
}
```

---

## 3. Get Candidate by ID

**Endpoint:** `GET /candidates/:candidateId`

**Description:** Retrieve a specific candidate by their ID.

**Example Request:**
```
GET /candidates/64f8a1b2c3d4e5f6a7b8c9d1
```

**Response (200):**
```json
{
  "status": true,
  "message": "Candidate retrieved successfully",
  "data": {
    "_id": "64f8a1b2c3d4e5f6a7b8c9d1",
    "name": "John Doe",
    "email": "john.doe@example.com",
    "rollNumber": "CAND001",
    "status": "pending",
    "exam": {
      "_id": "64f8a1b2c3d4e5f6a7b8c9d0",
      "title": "Mathematics Exam",
      "duration": 120,
      "totalQuestions": 50
    },
    "webcamSnapshots": [],
    "screenLogs": [],
    "violations": [],
    "createdAt": "2024-01-15T10:30:00.000Z"
  }
}
```

---

## 4. Update Candidate

**Endpoint:** `PUT /candidates/:candidateId`

**Description:** Update candidate information with validation and duplicate checking.

**Request Body:**
```json
{
  "name": "John Smith",
  "email": "john.smith@example.com",
  "rollNumber": "CAND002",
  "status": "in-progress"
}
```

**Response (200):**
```json
{
  "status": true,
  "message": "Candidate updated successfully",
  "data": {
    "_id": "64f8a1b2c3d4e5f6a7b8c9d1",
    "name": "John Smith",
    "email": "john.smith@example.com",
    "rollNumber": "CAND002",
    "status": "in-progress",
    "exam": {
      "_id": "64f8a1b2c3d4e5f6a7b8c9d0",
      "title": "Mathematics Exam",
      "duration": 120
    },
    "createdAt": "2024-01-15T10:30:00.000Z"
  }
}
```

---

## 5. Delete Candidate

**Endpoint:** `DELETE /candidates/:candidateId`

**Description:** Delete a specific candidate.

**Example Request:**
```
DELETE /candidates/64f8a1b2c3d4e5f6a7b8c9d1
```

**Response (200):**
```json
{
  "status": true,
  "message": "Candidate deleted successfully"
}
```

---

## 6. Bulk Delete Candidates

**Endpoint:** `DELETE /candidates/bulk/delete`

**Description:** Delete multiple candidates at once.

**Request Body:**
```json
{
  "candidateIds": [
    "64f8a1b2c3d4e5f6a7b8c9d1",
    "64f8a1b2c3d4e5f6a7b8c9d2",
    "64f8a1b2c3d4e5f6a7b8c9d3"
  ]
}
```

**Response (200):**
```json
{
  "status": true,
  "message": "3 candidate(s) deleted successfully"
}
```

---

## 7. Update Candidate Status

**Endpoint:** `PATCH /candidates/:candidateId/status`

**Description:** Update only the status of a candidate.

**Request Body:**
```json
{
  "status": "completed"
}
```

**Response (200):**
```json
{
  "status": true,
  "message": "Candidate status updated successfully",
  "data": {
    "_id": "64f8a1b2c3d4e5f6a7b8c9d1",
    "name": "John Doe",
    "email": "john.doe@example.com",
    "status": "completed",
    "exam": {
      "_id": "64f8a1b2c3d4e5f6a7b8c9d0",
      "title": "Mathematics Exam",
      "duration": 120
    }
  }
}
```

**Valid Status Values:**
- `pending`
- `in-progress`
- `completed`
- `disqualified`

---

## 8. Assign Exam to Candidate

**Endpoint:** `POST /candidates/:candidateId/assign-exam`

**Description:** Assign an exam to a specific candidate.

**Request Body:**
```json
{
  "examId": "64f8a1b2c3d4e5f6a7b8c9d0"
}
```

**Response (200):**
```json
{
  "status": true,
  "message": "Exam assigned to candidate successfully",
  "data": {
    "_id": "64f8a1b2c3d4e5f6a7b8c9d1",
    "name": "John Doe",
    "email": "john.doe@example.com",
    "exam": {
      "_id": "64f8a1b2c3d4e5f6a7b8c9d0",
      "title": "Mathematics Exam",
      "duration": 120,
      "totalQuestions": 50
    }
  }
}
```

---

## 9. Get Candidates by Exam

**Endpoint:** `GET /candidates/exam/:examId`

**Description:** Retrieve all candidates assigned to a specific exam.

**Query Parameters:**
- `page` (optional): Page number (default: 1)
- `limit` (optional): Items per page (default: 10)
- `status` (optional): Filter by status

**Example Request:**
```
GET /candidates/exam/64f8a1b2c3d4e5f6a7b8c9d0?page=1&limit=5&status=completed
```

**Response (200):**
```json
{
  "status": true,
  "message": "Candidates retrieved successfully",
  "data": {
    "candidates": [
      {
        "_id": "64f8a1b2c3d4e5f6a7b8c9d1",
        "name": "John Doe",
        "email": "john.doe@example.com",
        "status": "completed",
        "exam": {
          "_id": "64f8a1b2c3d4e5f6a7b8c9d0",
          "title": "Mathematics Exam",
          "duration": 120
        }
      }
    ],
    "pagination": {
      "currentPage": 1,
      "totalPages": 2,
      "totalCandidates": 15,
      "hasNextPage": true,
      "hasPrevPage": false
    }
  }
}
```

---

## 10. Get Candidate Statistics

**Endpoint:** `GET /candidates/stats/statistics`

**Description:** Retrieve comprehensive statistics about candidates.

**Response (200):**
```json
{
  "status": true,
  "message": "Statistics retrieved successfully",
  "data": {
    "totalCandidates": 150,
    "pendingCandidates": 45,
    "inProgressCandidates": 30,
    "completedCandidates": 60,
    "disqualifiedCandidates": 15,
    "recentCandidates": 25,
    "statusDistribution": {
      "pending": 45,
      "inProgress": 30,
      "completed": 60,
      "disqualified": 15
    }
  }
}
```

---

## 11. Search Candidates

**Endpoint:** `GET /candidates/search/query`

**Description:** Search candidates by name, email, or roll number.

**Query Parameters:**
- `query` (required): Search term
- `page` (optional): Page number (default: 1)
- `limit` (optional): Items per page (default: 10)

**Example Request:**
```
GET /candidates/search/query?query=john&page=1&limit=5
```

**Response (200):**
```json
{
  "status": true,
  "message": "Search completed successfully",
  "data": {
    "candidates": [
      {
        "_id": "64f8a1b2c3d4e5f6a7b8c9d1",
        "name": "John Doe",
        "email": "john.doe@example.com",
        "rollNumber": "CAND001",
        "status": "pending"
      }
    ],
    "searchQuery": "john",
    "pagination": {
      "currentPage": 1,
      "totalPages": 1,
      "totalCandidates": 1,
      "hasNextPage": false,
      "hasPrevPage": false
    }
  }
}
```

---

## Error Responses

### 400 Bad Request
```json
{
  "status": false,
  "message": "Invalid candidate ID format"
}
```

### 404 Not Found
```json
{
  "status": false,
  "message": "Candidate not found"
}
```

### 409 Conflict
```json
{
  "status": false,
  "message": "Email already exists"
}
```

### 500 Internal Server Error
```json
{
  "status": false,
  "message": "Internal server error",
  "error": "Error details"
}
```

---

## Candidate Model Schema

```javascript
{
  name: String (required),
  email: String (required, unique, lowercase),
  password: String (required, hashed),
  rollNumber: String (unique),
  exam: ObjectId (reference to Exam),
  webcamSnapshots: [{
    imageUrl: String,
    timestamp: Date
  }],
  screenLogs: [{
    event: String,
    timestamp: Date
  }],
  violations: [{
    violationType: String,
    severity: String (low/medium/high),
    timestamp: Date
  }],
  status: String (pending/in-progress/completed/disqualified),
  createdAt: Date
}
```

---

## Notes

1. **Password Security**: Passwords are automatically hashed using bcrypt before saving to the database.
2. **Email Uniqueness**: Email addresses must be unique across all candidates.
3. **Roll Number Uniqueness**: Roll numbers must be unique if provided.
4. **Status Management**: Status can only be one of the predefined values.
5. **Pagination**: All list endpoints support pagination with customizable page size.
6. **Search**: Search functionality is case-insensitive and works across multiple fields.
7. **Validation**: All inputs are thoroughly validated before processing.
8. **Error Handling**: Comprehensive error handling with meaningful error messages.
