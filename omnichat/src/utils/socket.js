import { io } from "socket.io-client";

const SOCKET_URL = "http://localhost:8000";

// ── Create socket instance (no auto-connect) ──────────────────────────────────
export const socket = io(SOCKET_URL, {
  autoConnect:         false,
  transports:          ["websocket", "polling"],
  reconnectionAttempts: 5,
  reconnectionDelay:   1000,
});

// ── Connect ───────────────────────────────────────────────────────────────────
// NOTE: Removed the `connectAttempted` module-level flag.
// It was causing a silent failure: if the module ever re-evaluated (HMR, strict
// mode double-invoke, etc.) the flag stayed `true` and the second user's socket
// never actually called socket.connect() — so their messages never sent and
// the other side never received anything.
// Guard is now: socket.connected || socket.active (already trying to connect).
export async function connectSocket() {
  // Already connected or actively connecting — skip
  if (socket.connected || socket.active) return;

  try {
    const res = await fetch(`${SOCKET_URL}/auth/token`, {
      credentials: "include",
    });

    if (!res.ok) {
      console.warn("Socket: could not get token, status", res.status);
      return;
    }

    const data  = await res.json();
    const token = data?.access_token;

    if (!token) {
      console.warn("Socket: no token in response");
      return;
    }

    socket.auth = { token };

    // Small delay so cookie is fully set before connecting
    await new Promise(r => setTimeout(r, 100));
    socket.connect();

  } catch (e) {
    console.error("Socket connect failed:", e);
  }
}

// ── Disconnect ────────────────────────────────────────────────────────────────
export function disconnectSocket() {
  if (socket.connected || socket.active) {
    socket.disconnect();
  }
}

// ── Room helpers ──────────────────────────────────────────────────────────────
export function joinRoom(roomId) {
  if (socket.connected && roomId) {
    socket.emit("join_room", { room_id: String(roomId) });
  }
}

export function leaveRoom(roomId) {
  if (socket.connected && roomId) {
    socket.emit("leave_room", { room_id: String(roomId) });
  }
}

// ── Send message ──────────────────────────────────────────────────────────────
export function sendSocketMessage(payload) {
  if (socket.connected) {
    socket.emit("send_message", {
      ...payload,
      room_id: String(payload.room_id),
    });
  }
}

// ── Typing ────────────────────────────────────────────────────────────────────
export function sendTyping(roomId, isTyping) {
  if (socket.connected) {
    socket.emit("typing", { room_id: String(roomId), is_typing: isTyping });
  }
}

// ── Reaction ──────────────────────────────────────────────────────────────────
export function sendReaction(msgId, emoji, roomId) {
  if (socket.connected) {
    socket.emit("react", { msg_id: msgId, emoji, room_id: String(roomId) });
  }
}

// ── Read receipt ──────────────────────────────────────────────────────────────
export function sendReadReceipt(roomId, otherUserId) {
  if (socket.connected) {
    socket.emit("read_receipt", {
      room_id:       String(roomId),
      other_user_id: otherUserId,
    });
  }
}

// ── AI message ────────────────────────────────────────────────────────────────
export function sendAiMessage(prompt, roomId) {
  if (socket.connected) {
    socket.emit("ai_message", { prompt, room_id: String(roomId) });
  }
}

export default socket;