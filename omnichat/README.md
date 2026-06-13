# OmniChat – Fix Instructions
# Apply these files in order. Each fix is explained below.

## FILES TO REPLACE
─────────────────────────────────────────────────────────────────────
FILE 1:  src/utils/socket.js
         ← Replace with: fixes/socket.js

FILE 2:  src/utils/api.js
         ← Replace with: fixes/api.js

FILE 3:  src/context/SocketContext.jsx
         ← Replace with: fixes/SocketContext.jsx

FILE 4:  src/pages/GeneralChat/GeneralChatLayout.jsx
         ← Replace with: fixes/GeneralChatLayout.jsx

FILE 5:  src/pages/GeneralChat/CreateRoomModal.jsx
         ← Replace with: fixes/CreateRoomModal.jsx

FILE 6:  Backend/auth.py
         ← Replace with: fixes/auth.py

## EXTRA STEPS
─────────────────────────────────────────────────────────────────────

STEP A – Register the /auth/token router in your FastAPI app (main.py)
  Your auth.py now exports a `router`. Add it to main.py:

    from auth import router as auth_token_router
    app.include_router(auth_token_router)

  (Your existing auth router in routers/auth.py is separate — this is just
   the single new GET /auth/token endpoint)

STEP B – Delete the stray copy in assets
  DELETE: src/assets/CreateRoomModal.jsx
  That folder is for static files only. The real modal is in GeneralChat/.

STEP C – Restart both servers
  Backend:  uvicorn main:app --reload --port 8000
  Frontend: npm run dev

## WHAT EACH FIX DOES
─────────────────────────────────────────────────────────────────────

socket.js
  BEFORE: const token = localStorage.getItem("token")  → always NULL
           because AuthContext uses HttpOnly cookies, never localStorage
  AFTER:  async auth callback fetches /auth/token using the cookie,
           gets a real JWT, passes it to Socket.IO handshake

api.js
  BEFORE: createGroup(groupName, groupDescription)  → wrong signature,
           wrong URL (/messages/groups/create), no member_ids support
  AFTER:  createGroup(body)  → POST /groups with JSON body
           { group_name, group_description, member_ids: [...] }

  BEFORE: getGroups() → GET /messages/groups/list  (wrong URL)
  AFTER:  getGroups() → GET /groups

  BEFORE: joinGroup() → POST /messages/groups/{id}/join  (wrong URL)
  AFTER:  joinGroup() → POST /groups/{id}/join

SocketContext.jsx
  BEFORE: socket.connect() called unconditionally on mount
  AFTER:  socket.connect() called only when isAuthenticated is true

  BEFORE: onAiResponse listened for "ai_response"
  AFTER:  onAiResponse listens for "ai_reply"  (what server.py actually emits)

  NOTE: emitTyping and emitReaction were already correct in your latest
        version (typing / react). No change needed there.

GeneralChatLayout.jsx
  BEFORE: joinRoom(activeRoom.room_id || activeRoom.group_id || activeRoom.id)
           → sends a plain number like "42" as room_id
  AFTER:  DM  → "dm_{lo}_{hi}"   (lower user_id always first, matches server)
           Group → "group_{group_id}"
           server.py routes based on room_id.startsWith("dm_") / "group_"
           so this was silently breaking ALL message delivery

  ADDED:  socket "notification" listener → refreshes sidebar when a new
           message arrives from someone not yet in your conversation list

CreateRoomModal.jsx
  BEFORE: createGroup({ group_name, group_description, member_ids })
           → called old api.js signature which ignored the object arg
  AFTER:  createGroup({ group_name, group_description, member_ids })
           → now works because api.js createGroup(body) passes it as JSON body

auth.py
  BEFORE: get_user_from_token(token: str) → one argument
           server.py calls get_user_from_token(token, db) → TypeError crash
           on EVERY socket connect → no user could ever authenticate via socket
  AFTER:  get_user_from_token(token: str, db: Session) → matches server.py call

  ADDED:  GET /auth/token endpoint
           → validates the HttpOnly cookie, returns a fresh JWT
           → used by socket.js to get a token for the Socket.IO handshake