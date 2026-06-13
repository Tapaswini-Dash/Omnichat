# Fix Authentication Redirects During User Search/Add Members

## Current Issue
- Typing in UsersPage search or CreateRoomModal → API 401 (cookie invalid) → axios interceptor → redirect to /auth
- No users show, repeated redirects

## Plan Steps (Approved)

### 1. Backend: Add /auth/refresh endpoint [✅ COMPLETE]
   - Edited Backend/routers/auth.py 
   - Added POST /auth/refresh with token rotation
   - **Run: `cd Backend && uvicorn server:app --reload`**

### 2. Frontend: Improve api.js error handling [✅ COMPLETE]
   - Added console.warn/log/error for 401/refresh
   - SKIP_AUTH_REDIRECT for /users, /admin/users → no auth redirect on search fail
   - Fixed shouldSkipRedirect pathname parsing

### 3. UsersPage.jsx: Graceful search error handling [✅ COMPLETE]
   - Added loadError state, try-catch load()
   - Error UI with Retry button
   - Console.error for debug

### 4. CreateRoomModal.jsx: Handle search failures [✅ COMPLETE]
   - Added searchError state, try-catch doSearch()
   - Error UI in DM/group tabs
   - Fixed res.data.users || res.data

### 5. AuthContext.jsx: Proactive session refresh [PENDING]
   - useEffect timer every 5min → getMe()

### 6. Test &amp; Verify [PENDING]
   - Backend running
   - Login → Admin → search no redirect
   - Group modal → search shows users or error msg

**Progress: 1/6 complete**

*Next: Improve api.js error handling (Step 2)*
**Action required:** `cd Backend && uvicorn server:app --reload`
Test search after restart.

