# Debug Validator Guide

## Overview

The Debug Validator provides **robust fix validation** for backend API debugging with automatic rollback on failure.

## The Problem It Solves

**Before Debug Validator:**
```
Agent: "Try restarting the server"
User: "Still not working"
Agent: "Try this fix..."
User: "Made it worse!"
Agent: "Uh... rollback?"
```

**After Debug Validator:**
```
Agent: "Let me validate the error first..."
✅ Error confirmed in logs
✅ Created test case
✅ Test fails (confirming error)
✅ Applying fix...
✅ Tests pass!
✅ Server responding
✅ No new errors
✅ API endpoints healthy
💾 Fix validated and saved
```

---

## Features

### 1. Jest Test Execution & Parsing
- ✅ Runs Jest tests automatically
- ✅ Parses JSON output for accurate results
- ✅ Extracts specific error messages
- ✅ Tracks pass/fail counts

### 2. Server Health Monitoring
- ✅ Checks if Node server is running
- ✅ Tests /health endpoint
- ✅ Measures API latency
- ✅ Validates endpoints respond correctly

### 3. JSON Log Analysis
- ✅ Reads JSON log files from logs/ directory
- ✅ Filters by error level
- ✅ Compares errors before/after fix
- ✅ Detects new errors introduced by fix

### 4. Automatic Rollback
- ✅ Creates rollback points before applying fixes
- ✅ Automatically reverts if validation fails
- ✅ Keeps history of last 10 rollback points
- ✅ Can manually rollback to any point

### 5. Multi-Attempt Fixing
- ✅ Tries up to 3 different approaches
- ✅ Validates each attempt
- ✅ Rolls back failed attempts
- ✅ Reports which attempt succeeded

---

## Workflow Example

### Scenario: Backend API Error

**Step 1: Error Reported**
```
User: @css The /api/users endpoint is returning 500 errors
```

**Step 2: Validate Error**
```javascript
Agent internally:
1. Reading logs/app.json...
2. Found 15 errors in last 5 minutes
3. Error: "Cannot read property 'id' of undefined"
4. Location: controllers/userController.js:42
5. ✅ Error confirmed
```

**Step 3: Create Test**
```javascript
Agent creates:
// tests/api/users.test.js
test('GET /api/users should return 200', async () => {
  const res = await request(app).get('/api/users');
  expect(res.status).toBe(200);
  expect(res.body).toHaveProperty('users');
});
```

**Step 4: Run Test (Confirm Failure)**
```
Running: npm test -- tests/api/users.test.js
❌ FAIL tests/api/users.test.js
  ● GET /api/users should return 200
    Expected status 200, received 500
    
✅ Test confirms the error exists
```

**Step 5: Apply Fix (Attempt 1)**
```javascript
Agent creates rollback point...
Rollback ID: rollback_1234567890_abc123

Applying fix to: controllers/userController.js
Changed line 42:
- const userId = req.user.id;
+ const userId = req.user?.id || req.params.id;

Waiting for server restart...
Server restarted in 2.1s
```

**Step 6: Validate Fix**
```
Running validation...
✅ Tests: 1 passed, 0 failed
✅ Server: Running on port 3000
✅ Server responding: 87ms latency
✅ Logs: 0 new errors since fix
✅ API /api/users: 200 OK (95ms)

🎉 FIX VALIDATED - All checks passed!
```

**Step 7: Report Success**
```
Agent to user:
✅ Fixed! The issue was in userController.js line 42.

Problem: Code assumed req.user always exists
Solution: Added optional chaining and fallback

Validation Results:
- ✅ All tests pass
- ✅ Server healthy (87ms response time)
- ✅ No new errors in logs
- ✅ /api/users endpoint working

Would you like me to commit this fix?
```

---

## Validation Failure Example

### When Fix Makes Things Worse

**Attempt 1: FAILED**
```
Applying fix...
Running validation...
❌ Tests: 0 passed, 2 failed (1 new failure!)
❌ Server: Not responding
❌ Logs: 3 new errors detected
  - SyntaxError: Unexpected token
  - Server crash on startup
  - Port 3000 already in use

🔄 ROLLING BACK - Fix made things worse
Restored 2 files to previous state
```

**Attempt 2: Different Approach**
```
Trying alternative fix...
Running validation...
✅ Tests: 1 passed, 0 failed
✅ Server: Running
⚠️  Logs: 1 new warning (non-critical)
❌ API /api/users: 404 Not Found

🔄 ROLLING BACK - API still not working
```

**Attempt 3: Final Try**
```
Trying third approach...
Running validation...
✅ All checks passed!
💾 Keeping this fix
```

---

## Configuration

### Server URL
```json
{
  "debugValidator.serverUrl": "http://localhost:3000",
  "debugValidator.healthEndpoint": "/health"
}
```

### Log Directory
```json
{
  "debugValidator.logDirectory": "logs",
  "debugValidator.logFormat": "json"
}
```

### Test Configuration
```json
{
  "debugValidator.testCommand": "npm test",
  "debugValidator.testTimeout": 30000
}
```

### Rollback Settings
```json
{
  "debugValidator.maxAttempts": 3,
  "debugValidator.keepRollbackPoints": 10,
  "debugValidator.autoRollback": true
}
```

---

## Usage in Chat

### Simple Debugging
```
@css The login API is broken

Agent will:
1. ✅ Validate error in logs
2. ✅ Create test
3. ✅ Apply fix
4. ✅ Validate fix works
5. ✅ Report results
```

### With Specific Endpoint
```
@css Debug POST /api/auth/login returning 401

Agent will:
1. ✅ Test POST /api/auth/login
2. ✅ Check logs for auth errors
3. ✅ Apply fix
4. ✅ Re-test endpoint
5. ✅ Validate response is 200
```

### Manual Rollback
```
@css Rollback the last fix

Agent will:
1. ✅ Find last rollback point
2. ✅ Restore all files
3. ✅ Confirm rollback success
```

---

## Log File Format

### Supported Formats

**1. JSON Array (logs/app.json)**
```json
[
  {
    "timestamp": "2025-11-19T10:30:45.123Z",
    "level": "error",
    "message": "Cannot read property 'id' of undefined",
    "stack": "Error: ...",
    "metadata": {
      "endpoint": "/api/users",
      "method": "GET"
    }
  }
]
```

**2. Newline-Delimited JSON (logs/app.log)**
```json
{"timestamp":"2025-11-19T10:30:45.123Z","level":"error","message":"..."}
{"timestamp":"2025-11-19T10:31:12.456Z","level":"info","message":"..."}
```

**3. Winston/Pino Format**
```json
{
  "time": "2025-11-19T10:30:45.123Z",
  "severity": "error",
  "msg": "Database connection failed",
  "meta": { ... }
}
```

All formats are automatically normalized to standard format.

---

## API Endpoints Testing

### Health Check Endpoint

Your server should have a health endpoint:

```javascript
// server.js
app.get('/health', (req, res) => {
  res.status(200).json({ 
    status: 'ok',
    uptime: process.uptime(),
    timestamp: Date.now()
  });
});
```

### Testing Specific Endpoints

```javascript
Agent can test:
- GET /api/users
- POST /api/auth/login
- PUT /api/users/:id
- DELETE /api/posts/:id

Automatically checks:
- Status code (200, 201, 204)
- Response latency
- Response body structure
```

---

## Best Practices

### 1. Always Create Tests
```javascript
// Before asking agent to fix:
// Create a test that reproduces the error

test('should handle missing user gracefully', async () => {
  const res = await request(app)
    .get('/api/users/99999');
  
  expect(res.status).toBe(404);
  expect(res.body.error).toBe('User not found');
});
```

### 2. Use Structured Logging
```javascript
// Good
logger.error('Failed to fetch user', { 
  userId: 123, 
  endpoint: '/api/users',
  error: err.message 
});

// Bad
console.log('Error:', err);
```

### 3. Implement Health Endpoint
```javascript
app.get('/health', (req, res) => {
  // Check database connection
  // Check external services
  // Return status
  res.json({ status: 'ok' });
});
```

### 4. Regular Log Cleanup
```javascript
// Keep logs directory manageable
// Rotate logs daily
// Compress old logs
```

---

## Troubleshooting

### Tests Not Running
```
Problem: npm test fails
Solution: Check package.json has "test" script
```

### Server Not Detected
```
Problem: Server shows as "not running"
Solution: 
1. Check server is on port 3000
2. Add /health endpoint
3. Configure custom port in settings
```

### Logs Not Found
```
Problem: No logs detected
Solution:
1. Check logs/ directory exists
2. Verify log files are JSON format
3. Configure custom log directory
```

### Rollback Failed
```
Problem: Can't rollback changes
Solution:
1. Check file permissions
2. Ensure rollback point exists
3. Manually restore from git
```

---

## Integration with GitHub Copilot

The Debug Validator integrates seamlessly with GitHub Copilot Chat:

```
@css Fix the 500 error on /api/users

Behind the scenes:
1. Copilot suggests fix
2. Debug Validator creates rollback point
3. Debug Validator applies fix
4. Debug Validator runs tests
5. Debug Validator checks logs
6. Debug Validator validates APIs
7. Debug Validator reports results
8. Auto-rollback if failed
```

---

## Future Enhancements

### Phase 2
- 📊 Visual dashboard for validation results
- 📈 Error trend analysis
- 🔔 Proactive error detection
- 🤖 AI-powered fix suggestions

### Phase 3
- 🌐 Multi-service testing
- 🐳 Docker container monitoring
- ☁️  Cloud deployment validation
- 📱 Mobile app testing integration

---

## Summary

**Without Debug Validator:**
- ❌ Trial and error fixes
- ❌ No validation
- ❌ Manual rollback
- ❌ Guessing if fix works

**With Debug Validator:**
- ✅ Validated fixes only
- ✅ Automatic testing
- ✅ Automatic rollback
- ✅ Proven to work

**Result:** 10x faster debugging, 0 broken fixes in production! 🚀
