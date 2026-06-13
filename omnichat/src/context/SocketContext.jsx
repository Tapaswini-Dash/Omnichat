import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useRef,
} from "react";
import { useAuth } from "./AuthContext";
import {
  socket,
  connectSocket,
  disconnectSocket,
  joinRoom as socketJoinRoom,
  leaveRoom as socketLeaveRoom,
  sendSocketMessage,
  sendTyping,
  sendReaction,
  sendReadReceipt,
  sendAiMessage,
} from "../utils/socket";

const SocketContext = createContext(null);

export const SocketProvider = ({ children }) => {
  const { isAuthenticated, user } = useAuth();
  const [connected, setConnected]     = useState(false);
  const [onlineUsers, setOnlineUsers] = useState(new Set());

  const messageCallbacks  = useRef([]);
  const typingCallbacks   = useRef([]);
  const reactionCallbacks = useRef([]);

  // Track previous user_id so we can force reconnect on user switch
  const prevUserIdRef = useRef(null);

  // ── Connect / disconnect when auth state changes ──────────────────────────
  useEffect(() => {
    if (isAuthenticated && user) {
      const currentUserId = user.user_id;

      // If a DIFFERENT user logged in (e.g. Bob tab → Alice tab, same browser),
      // force a full disconnect first so the old token is cleared from the socket.
      // Without this, socket.js's `socket.active` guard skips connectSocket()
      // and the new user's socket stays authenticated as the previous user.
      if (prevUserIdRef.current !== null && prevUserIdRef.current !== currentUserId) {
        console.log(`👤 User switched (${prevUserIdRef.current} → ${currentUserId}), forcing reconnect`);
        disconnectSocket();
        setTimeout(() => connectSocket(), 250);
      } else {
        connectSocket();
      }

      prevUserIdRef.current = currentUserId;
    } else {
      disconnectSocket();
      setConnected(false);
      setOnlineUsers(new Set());
      prevUserIdRef.current = null;
    }
  }, [isAuthenticated, user]);

  // ── Socket event listeners ────────────────────────────────────────────────
  useEffect(() => {
    const onConnect    = () => { setConnected(true);  console.log("🔌 Socket connected"); };
    const onDisconnect = (reason) => { setConnected(false); console.log("🔌 Socket disconnected:", reason); };

    const onUserOnline  = ({ user_id }) =>
      setOnlineUsers(prev => new Set([...prev, Number(user_id)]));

    const onUserOffline = ({ user_id }) =>
      setOnlineUsers(prev => {
        const next = new Set(prev);
        next.delete(Number(user_id));
        return next;
      });

    // Sent once by server when WE connect — full list of who's already online.
    // Fixes: users who connected before us always showed "Last seen X" forever.
    const onOnlineList = (users) =>
      setOnlineUsers(new Set(users.map(u => Number(u.user_id))));

    const onNewMessage    = (msg)  => messageCallbacks.current.forEach(cb => cb(msg));
    const onUserTyping    = (data) => typingCallbacks.current.forEach(cb => cb(data));
    const onReactionAdded = (data) => reactionCallbacks.current.forEach(cb => cb(data));

    socket.on("connect",           onConnect);
    socket.on("disconnect",        onDisconnect);
    socket.on("user_online",       onUserOnline);
    socket.on("user_offline",      onUserOffline);
    socket.on("online_users_list", onOnlineList);
    socket.on("new_message",       onNewMessage);
    socket.on("user_typing",       onUserTyping);
    socket.on("reaction_added",    onReactionAdded);

    return () => {
      socket.off("connect",           onConnect);
      socket.off("disconnect",        onDisconnect);
      socket.off("user_online",       onUserOnline);
      socket.off("user_offline",      onUserOffline);
      socket.off("online_users_list", onOnlineList);
      socket.off("new_message",       onNewMessage);
      socket.off("user_typing",       onUserTyping);
      socket.off("reaction_added",    onReactionAdded);
    };
  }, []);

  const onMessage = useCallback((cb) => {
    messageCallbacks.current.push(cb);
    return () => { messageCallbacks.current = messageCallbacks.current.filter(f => f !== cb); };
  }, []);

  const onTyping = useCallback((cb) => {
    typingCallbacks.current.push(cb);
    return () => { typingCallbacks.current = typingCallbacks.current.filter(f => f !== cb); };
  }, []);

  const onReaction = useCallback((cb) => {
    reactionCallbacks.current.push(cb);
    return () => { reactionCallbacks.current = reactionCallbacks.current.filter(f => f !== cb); };
  }, []);

  const onAiResponse = useCallback((cb) => {
    socket.on("ai_response", cb);
    return () => socket.off("ai_response", cb);
  }, []);

  const emitMessage     = useCallback((payload) => sendSocketMessage(payload), []);
  const emitTyping      = useCallback((roomId, isTyping) => sendTyping(roomId, isTyping), []);
  const emitReaction    = useCallback((msgId, emoji, roomId) => sendReaction(msgId, emoji, roomId), []);
  const emitReadReceipt = useCallback((roomId, otherId) => sendReadReceipt(roomId, otherId), []);
  const emitAiMessage   = useCallback((prompt, roomId) => sendAiMessage(prompt, roomId), []);
  const joinRoom        = useCallback((roomId) => socketJoinRoom(roomId), []);
  const leaveRoom       = useCallback((roomId) => socketLeaveRoom(roomId), []);

  return (
    <SocketContext.Provider value={{
      socket,
      connected,
      onlineUsers,
      onMessage,
      onTyping,
      onReaction,
      onAiResponse,
      emitMessage,
      emitTyping,
      emitReaction,
      emitReadReceipt,
      emitAiMessage,
      joinRoom,
      leaveRoom,
    }}>
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => {
  const ctx = useContext(SocketContext);
  if (!ctx) throw new Error("useSocket must be used inside <SocketProvider>");
  return ctx;
};

export default SocketContext;