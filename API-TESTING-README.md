# Notifications API Testing Guide

## Overview

This guide provides comprehensive instructions for testing the Enhanced Notifications API using Postman or any HTTP client. The API supports user management, individual and bulk notifications, with priority levels and advanced filtering.

## Quick Start

### 1. Start the Backend Server

```bash
cd backend
npm install
npm start
# Server will run on http://localhost:3002
```

### 2. Verify Server Health

```
GET http://localhost:3002/health
```

**Expected Response:**

```json
{
  "status": "OK",
  "timestamp": "2025-08-28T10:30:00.000Z",
  "users": 4,
  "notifications": 3
}
```

---

## API Endpoints Reference

### 🏥 Health & Statistics

#### Health Check

- **Method:** `GET`
- **URL:** `http://localhost:3002/health`
- **Purpose:** Verify server status and basic metrics

#### Get Statistics

- **Method:** `GET`
- **URL:** `http://localhost:3002/api/stats`
- **Query Parameters:**
  - `userEmail` (optional): Get user-specific stats

**Example Request:**

```
GET http://localhost:3002/api/stats?userEmail=user1@company.com
```

**Expected Response:**

```json
{
  "total_notifications": 10,
  "total_users": 4,
  "priority_breakdown": {
    "high": 2,
    "normal": 6,
    "low": 2
  },
  "user_stats": {
    "total": 5,
    "unread": 2,
    "read": 3
  }
}
```

---

### 👥 User Management

#### List All Active Users

- **Method:** `GET`
- **URL:** `http://localhost:3002/api/users`

**Expected Response:**

```json
[
  {
    "id": 1,
    "email": "admin@company.com",
    "name": "Admin User",
    "active": true
  },
  {
    "id": 2,
    "email": "user1@company.com",
    "name": "John Doe",
    "active": true
  }
]
```

#### Get Specific User

- **Method:** `GET`
- **URL:** `http://localhost:3002/api/users/:email`

**Example:**

```
GET http://localhost:3002/api/users/user1@company.com
```

#### Create New User

- **Method:** `POST`
- **URL:** `http://localhost:3002/api/users`
- **Headers:** `Content-Type: application/json`

**Request Body:**

```json
{
  "email": "newuser@company.com",
  "name": "New User",
  "active": true
}
```

**Expected Response:**

```json
{
  "id": 5,
  "email": "newuser@company.com",
  "name": "New User",
  "active": true,
  "createdAt": "2025-08-28T10:30:00.000Z"
}
```

---

### 📨 Notification Management

#### Get User Notifications

- **Method:** `GET`
- **URL:** `http://localhost:3002/api/notifications/:userEmail`
- **Query Parameters:**
  - `unread_only=true`: Show only unread notifications
  - `priority=high|normal|low`: Filter by priority
  - `limit=10`: Limit number of results

**Example Requests:**

```bash
# Get all notifications for user
GET http://localhost:3002/api/notifications/user1@company.com

# Get only unread notifications
GET http://localhost:3002/api/notifications/user1@company.com?unread_only=true

# Get high priority notifications only
GET http://localhost:3002/api/notifications/user1@company.com?priority=high

# Get last 5 unread notifications
GET http://localhost:3002/api/notifications/user1@company.com?unread_only=true&limit=5
```

**Expected Response:**

```json
{
  "notifications": [
    {
      "id": 1,
      "from": "admin@company.com",
      "to": "user1@company.com",
      "message": "Welcome to the system! Please complete your profile setup.",
      "timestamp": "2025-08-28T10:00:00.000Z",
      "read": false,
      "priority": "normal"
    }
  ],
  "total": 1,
  "unread": 1
}
```

#### Send Individual Notification

- **Method:** `POST`
- **URL:** `http://localhost:3002/api/notifications`
- **Headers:** `Content-Type: application/json`

**Request Body:**

```json
{
  "from": "user1@company.com",
  "to": "user2@company.com",
  "message": "Hello! How are you doing today?",
  "priority": "normal"
}
```

**Expected Response:**

```json
{
  "notification": {
    "id": 15,
    "from": "user1@company.com",
    "to": "user2@company.com",
    "message": "Hello! How are you doing today?",
    "priority": "normal",
    "timestamp": "2025-08-28T10:30:00.000Z",
    "read": false
  },
  "message": "Notification sent successfully"
}
```

#### Send Bulk Notifications

- **Method:** `POST`
- **URL:** `http://localhost:3002/api/notifications/bulk`
- **Headers:** `Content-Type: application/json`

**Request Body:**

```json
{
  "from": "admin@company.com",
  "recipients": ["user1@company.com", "user2@company.com", "user3@company.com"],
  "message": "System maintenance will occur tonight from 2-4 AM UTC.",
  "priority": "high"
}
```

**Expected Response:**

```json
{
  "sent": [
    {
      "id": 16,
      "from": "admin@company.com",
      "to": "user1@company.com",
      "message": "System maintenance will occur tonight from 2-4 AM UTC.",
      "priority": "high",
      "timestamp": "2025-08-28T10:30:00.000Z",
      "read": false
    }
  ],
  "errors": [],
  "total_sent": 3,
  "total_errors": 0
}
```

#### Mark Notification as Read

- **Method:** `PUT`
- **URL:** `http://localhost:3002/api/notifications/:id/read`

**Example:**

```
PUT http://localhost:3002/api/notifications/1/read
```

**Expected Response:**

```json
{
  "notification": {
    "id": 1,
    "from": "admin@company.com",
    "to": "user1@company.com",
    "message": "Welcome to the system!",
    "timestamp": "2025-08-28T10:00:00.000Z",
    "read": true,
    "readAt": "2025-08-28T10:30:00.000Z",
    "priority": "normal"
  },
  "message": "Notification marked as read"
}
```

#### Mark All User Notifications as Read

- **Method:** `PUT`
- **URL:** `http://localhost:3002/api/notifications/user/:userEmail/read-all`

**Example:**

```
PUT http://localhost:3002/api/notifications/user/user1@company.com/read-all
```

**Expected Response:**

```json
{
  "message": "Marked 3 notifications as read",
  "updated": 3
}
```

#### Get All Notifications (Admin)

- **Method:** `GET`
- **URL:** `http://localhost:3002/api/notifications`
- **Query Parameters:**
  - `limit=10`: Limit results
  - `user=email`: Filter by user (sender or receiver)
  - `priority=high|normal|low`: Filter by priority

**Example:**

```
GET http://localhost:3002/api/notifications?limit=10&priority=high
```

#### Delete Notification

- **Method:** `DELETE`
- **URL:** `http://localhost:3002/api/notifications/:id`

**Example:**

```
DELETE http://localhost:3002/api/notifications/1
```

**Expected Response:**

```json
{
  "message": "Notification deleted successfully",
  "deleted": {
    "id": 1,
    "from": "admin@company.com",
    "to": "user1@company.com",
    "message": "Welcome to the system!",
    "timestamp": "2025-08-28T10:00:00.000Z",
    "read": false,
    "priority": "normal"
  }
}
```

---

## 🧪 Postman Testing Scenarios

### Scenario 1: Complete User Workflow

1. **Check Server Health**

   ```
   GET http://localhost:3002/health
   ```

2. **List Available Users**

   ```
   GET http://localhost:3002/api/users
   ```

3. **Send a Notification**

   ```
   POST http://localhost:3002/api/notifications
   Body: {
     "from": "user1@company.com",
     "to": "user2@company.com",
     "message": "Hello from User 1!",
     "priority": "normal"
   }
   ```

4. **Check Recipient's Notifications**

   ```
   GET http://localhost:3002/api/notifications/user2@company.com
   ```

5. **Mark Notification as Read**
   ```
   PUT http://localhost:3002/api/notifications/{notification_id}/read
   ```

### Scenario 2: Bulk Messaging

1. **Send Bulk Notification**

   ```
   POST http://localhost:3002/api/notifications/bulk
   Body: {
     "from": "admin@company.com",
     "recipients": ["user1@company.com", "user2@company.com"],
     "message": "Important announcement for all users.",
     "priority": "high"
   }
   ```

2. **Check Statistics**
   ```
   GET http://localhost:3002/api/stats
   ```

### Scenario 3: Error Handling Tests

1. **Invalid User Email**

   ```
   GET http://localhost:3002/api/notifications/invalid@email.com
   Expected: 404 Not Found
   ```

2. **Missing Required Fields**

   ```
   POST http://localhost:3002/api/notifications
   Body: { "from": "user1@company.com" }
   Expected: 400 Bad Request
   ```

3. **Send to Self**
   ```
   POST http://localhost:3002/api/notifications
   Body: {
     "from": "user1@company.com",
     "to": "user1@company.com",
     "message": "Self message"
   }
   Expected: 400 Bad Request
   ```

---

## 🔧 Postman Collection Setup

### Environment Variables

Create a Postman environment with these variables:

- `base_url`: `http://localhost:3002`
- `api_base`: `{{base_url}}/api`
- `test_user1`: `user1@company.com`
- `test_user2`: `user2@company.com`
- `admin_user`: `admin@company.com`

### Pre-request Scripts

Add this to collection pre-request script to ensure server is running:

```javascript
pm.sendRequest(
  {
    url: pm.environment.get("base_url") + "/health",
    method: "GET",
  },
  function (err, res) {
    if (err || res.code !== 200) {
      throw new Error(
        "Backend server is not running! Please start with 'npm start' in backend directory."
      );
    }
  }
);
```

### Tests Scripts

Add common tests to validate responses:

```javascript
// Test for successful response
pm.test("Status code is successful", function () {
  pm.expect(pm.response.code).to.be.oneOf([200, 201]);
});

// Test response time
pm.test("Response time is less than 1000ms", function () {
  pm.expect(pm.response.responseTime).to.be.below(1000);
});

// Test JSON response
pm.test("Response is JSON", function () {
  pm.response.to.be.json;
});
```

---

## 🚀 Advanced Testing

### Load Testing

Test multiple concurrent requests:

```bash
# Send 10 notifications simultaneously
for i in {1..10}; do
  curl -X POST http://localhost:3002/api/notifications \
    -H "Content-Type: application/json" \
    -d '{"from":"user1@company.com","to":"user2@company.com","message":"Load test '$i'","priority":"normal"}' &
done
```

### Validation Testing

Test input validation with various invalid inputs:

1. **Invalid Email Format**

   ```json
   { "from": "invalid-email", "to": "user2@company.com", "message": "Test" }
   ```

2. **Empty Message**

   ```json
   { "from": "user1@company.com", "to": "user2@company.com", "message": "" }
   ```

3. **Long Message (>500 chars)**

   ```json
   {
     "from": "user1@company.com",
     "to": "user2@company.com",
     "message": "Very long message..."
   }
   ```

4. **Invalid Priority**
   ```json
   {
     "from": "user1@company.com",
     "to": "user2@company.com",
     "message": "Test",
     "priority": "urgent"
   }
   ```

---

## 📊 Expected Results Summary

| Test Case               | Expected Status | Expected Response                 |
| ----------------------- | --------------- | --------------------------------- |
| Health Check            | 200             | Server status and metrics         |
| List Users              | 200             | Array of user objects             |
| Send Valid Notification | 201             | Notification object with ID       |
| Get User Notifications  | 200             | Notifications array with metadata |
| Mark as Read            | 200             | Updated notification object       |
| Delete Notification     | 200             | Confirmation message              |
| Invalid User            | 404             | Error message                     |
| Invalid Input           | 400             | Validation error details          |
| Bulk Send               | 201             | Results with sent/error counts    |

---

## 🛠️ Troubleshooting

### Common Issues

1. **Server Not Starting**

   - Check if port 3001 is available
   - Ensure Node.js is installed
   - Run `npm install` in backend directory

2. **Connection Refused**

   - Verify server is running: `GET http://localhost:3002/health`
   - Check firewall settings
   - Ensure correct port (3001)

3. **Validation Errors**

   - Check request body format
   - Verify all required fields are present
   - Ensure email addresses are valid

4. **404 Errors**
   - Verify endpoint URLs
   - Check if user emails exist in system
   - Ensure notification IDs are valid

### Debug Commands

```bash
# Check server logs
cd backend && npm start

# Test with curl
curl -X GET http://localhost:3002/health

# Check if port is in use
netstat -tulpn | grep 3001
```

---

## 📝 Notes

- All timestamps are in ISO 8601 format
- Priority levels: `low`, `normal`, `high`
- User emails must be unique and valid format
- Messages are limited to 500 characters
- Server uses in-memory storage (data resets on restart)
- CORS is enabled for frontend development

Happy Testing! 🎉
