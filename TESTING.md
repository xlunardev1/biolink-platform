# 🧪 Testing Guide

## Quick Test with cURL

### 1. Register a New User

```bash
curl -X POST http://localhost:3001/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "username": "testuser",
    "email": "test@example.com",
    "password": "test123"
  }'
```

Expected response:
```json
{
  "message": "User created successfully",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": 1,
    "username": "testuser",
    "email": "test@example.com",
    "display_name": "testuser"
  }
}
```

Save the token for next requests!

### 2. Login

```bash
curl -X POST http://localhost:3001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "test123"
  }'
```

### 3. Get Current User Info

```bash
curl -X GET http://localhost:3001/api/auth/me \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

### 4. Update Profile

```bash
curl -X PUT http://localhost:3001/api/profile \
  -H "Authorization: Bearer YOUR_TOKEN_HERE" \
  -H "Content-Type: application/json" \
  -d '{
    "display_name": "Test User",
    "bio": "This is my bio!",
    "theme": "purple"
  }'
```

### 5. Add a Link

```bash
curl -X POST http://localhost:3001/api/links \
  -H "Authorization: Bearer YOUR_TOKEN_HERE" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "My Website",
    "url": "https://example.com",
    "icon": "🌐"
  }'
```

### 6. Get All Your Links

```bash
curl -X GET http://localhost:3001/api/links \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

### 7. Get Public Profile

```bash
curl -X GET http://localhost:3001/api/profile/testuser
```

### 8. Get Analytics

```bash
curl -X GET "http://localhost:3001/api/analytics?period=7days" \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

## Testing with Postman

1. Import the following collection:

```json
{
  "info": {
    "name": "LinkHub API",
    "schema": "https://schema.getpostman.com/json/collection/v2.1.0/collection.json"
  },
  "item": [
    {
      "name": "Auth",
      "item": [
        {
          "name": "Register",
          "request": {
            "method": "POST",
            "header": [{"key": "Content-Type", "value": "application/json"}],
            "body": {
              "mode": "raw",
              "raw": "{\n  \"username\": \"testuser\",\n  \"email\": \"test@example.com\",\n  \"password\": \"test123\"\n}"
            },
            "url": "http://localhost:3001/api/auth/register"
          }
        }
      ]
    }
  ]
}
```

2. Set up environment variables:
   - `base_url`: `http://localhost:3001`
   - `token`: (will be filled after login)

## JavaScript Testing Examples

### Browser Console Testing

Open browser console on the frontend and try:

```javascript
// Register
const response = await fetch('http://localhost:3001/api/auth/register', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    username: 'consoletest',
    email: 'console@test.com',
    password: 'test123'
  })
});
const data = await response.json();
console.log(data);

// Save token
localStorage.setItem('token', data.token);

// Add a link
const addLink = await fetch('http://localhost:3001/api/links', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${localStorage.getItem('token')}`
  },
  body: JSON.stringify({
    title: 'GitHub',
    url: 'https://github.com'
  })
});
console.log(await addLink.json());
```

## Common Issues

### 1. CORS Error
**Problem:** "Access to fetch blocked by CORS policy"

**Solution:** Server is configured to allow all origins in development. If you still see this, make sure server is running.

### 2. 401 Unauthorized
**Problem:** "Invalid token" or "No token provided"

**Solution:** Make sure you're including the Authorization header:
```
Authorization: Bearer YOUR_ACTUAL_TOKEN
```

### 3. Database Locked
**Problem:** "database is locked"

**Solution:** Close any database browser tools and restart the server.

### 4. Port Already in Use
**Problem:** "EADDRINUSE: address already in use :::3001"

**Solution:** 
```bash
# Find and kill process
lsof -ti:3001 | xargs kill -9

# Or change port in .env
PORT=3002
```

## Performance Testing

### Load Testing with Apache Bench

```bash
# Test 100 requests with 10 concurrent connections
ab -n 100 -c 10 http://localhost:3001/api/health
```

### Database Query Performance

```bash
# Enter SQLite shell
sqlite3 server/database/biolink.db

# Check query plan
EXPLAIN QUERY PLAN SELECT * FROM users WHERE username = 'test';

# Check indexes
.indexes users
```

## Security Testing

### 1. Test Password Requirements

```bash
# Should fail - password too short
curl -X POST http://localhost:3001/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"username": "test", "email": "test@test.com", "password": "123"}'
```

### 2. Test JWT Expiration

JWT tokens expire after 30 days. Test by:
1. Registering a user
2. Modifying the token
3. Trying to access protected routes

### 3. SQL Injection Test

The API uses parameterized queries to prevent SQL injection:

```bash
# This should NOT work (safely handled)
curl -X POST http://localhost:3001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "admin@test.com OR 1=1", "password": "anything"}'
```

## Integration Tests

Create a test file `test.js`:

```javascript
const assert = require('assert');

async function runTests() {
  const baseUrl = 'http://localhost:3001/api';
  
  // Test 1: Register
  const registerRes = await fetch(`${baseUrl}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      username: 'testuser' + Date.now(),
      email: `test${Date.now()}@example.com`,
      password: 'test123'
    })
  });
  
  const registerData = await registerRes.json();
  assert(registerData.token, 'Should receive token');
  console.log('✅ Register test passed');
  
  // Test 2: Add link
  const token = registerData.token;
  const linkRes = await fetch(`${baseUrl}/links`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({
      title: 'Test Link',
      url: 'https://example.com'
    })
  });
  
  const linkData = await linkRes.json();
  assert(linkData.id, 'Should receive link ID');
  console.log('✅ Add link test passed');
  
  console.log('\n🎉 All tests passed!');
}

runTests().catch(console.error);
```

Run with: `node test.js`

## Monitoring

### Check Server Health

```bash
# Continuous monitoring
watch -n 1 "curl -s http://localhost:3001/api/health | jq"
```

### Database Statistics

```bash
# Get database size
du -h server/database/biolink.db

# Count records
sqlite3 server/database/biolink.db "SELECT 
  (SELECT COUNT(*) FROM users) as users,
  (SELECT COUNT(*) FROM links) as links,
  (SELECT COUNT(*) FROM analytics) as analytics;"
```

## Cleanup for Fresh Start

```bash
# Stop server
# Delete database
rm server/database/biolink.db

# Reinitialize
cd server
npm run init-db
npm start
```
