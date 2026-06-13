import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useRef,
} from "react";
import { useAuth } from "../../context/AuthContext";
import { socket } from "../../utils/socket";

const SocketContext = createContext(null);

export const SocketProvider = ({ children }) => {
  const { token, isAuthenticated } = useAuth();
  const [connected, setConnected] = useState(false);
  const [onlineUsers, setOnlineUsers] = useState(new Set());

  // Message listeners registered by child components
  const messageCallbacks = useRef([]);
  const typingCallbacks = useRef([]);
  const reactionCallbacks = useRef([]);

  // ── Monitor socket connection ─────────────────────────────────────────────
  useEffect(() => {
    const handleConnect = () => setConnected(true);
    const handleDisconnect = () => setConnected(false);
    
    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);
    
    return () => {
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
    };
  }, []);

  // ── Socket event listeners ────────────────────────────────────────────────
  useEffect(() => {
    const onConnect = () => {
      setConnected(true);
      console.log("🔌 Socket connected");
    };

    const onDisconnect = () => {
      setConnected(false);
      console.log("🔌 Socket disconnected");
    };

    const onUserOnline = ({ user_id }) => {
      setOnlineUsers((prev) => new Set([...prev, user_id]));
    };

    const onUserOffline = ({ user_id }) => {
      setOnlineUsers((prev) => {
        const next = new Set(prev);
        next.delete(user_id);
        return next;
      });
    };

    const onNewMessage = (msg) => {
      messageCallbacks.current.forEach((cb) => cb(msg));
    };

    const onUserTyping = (data) => {
      typingCallbacks.current.forEach((cb) => cb(data));
    };

    const onReactionAdded = (data) => {
      reactionCallbacks.current.forEach((cb) => cb(data));
    };

    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    socket.on("user_online", onUserOnline);
    socket.on("user_offline", onUserOffline);
    socket.on("new_message", onNewMessage);
    socket.on("user_typing", onUserTyping);
    socket.on("reaction_added", onReactionAdded);

    return () => {
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
      socket.off("user_online", onUserOnline);
      socket.off("user_offline", onUserOffline);
      socket.off("new_message", onNewMessage);
      socket.off("user_typing", onUserTyping);
      socket.off("reaction_added", onReactionAdded);
    };
  }, []);

  // ── Register/unregister callbacks ─────────────────────────────────────────
  const onMessage = useCallback((cb) => {
    messageCallbacks.current.push(cb);
    return () => {
      messageCallbacks.current = messageCallbacks.current.filter((f) => f !== cb);
    };
  }, []);

  const onTyping = useCallback((cb) => {
    typingCallbacks.current.push(cb);
    return () => {
      typingCallbacks.current = typingCallbacks.current.filter((f) => f !== cb);
    };
  }, []);

  const onReaction = useCallback((cb) => {
    reactionCallbacks.current.push(cb);
    return () => {
      reactionCallbacks.current = reactionCallbacks.current.filter((f) => f !== cb);
    };
  }, []);

  // ── Listen for AI responses ───────────────────────────────────────────────
  const onAiResponse = useCallback((cb) => {
    socket.on("ai_response", cb);
    return () => socket.off("ai_response", cb);
  }, []);

  // ── Emit helpers ──────────────────────────────────────────────────────────
  const sendSocketMessage = (payload) => socket.emit("send_message", payload);
  const sendTyping = (roomId, isTyping) => socket.emit("user_typing", { room_id: roomId, is_typing: isTyping });
  const sendReaction = (msgId, emoji, roomId) => socket.emit("react_message", { msg_id: msgId, emoji, room_id: roomId });
  const sendReadReceipt = (roomId, otherUserId) => socket.emit("read_receipt", { room_id: roomId, user_id: otherUserId });
  const sendAiMessage = (prompt, roomId) => socket.emit("ai_message", { prompt, room_id: roomId });
  const joinRoom = (roomId) => socket.emit("join_room", { room_id: roomId });
  const leaveRoom = (roomId) => socket.emit("leave_room", { room_id: roomId });

  const emitMessage = (payload) => sendSocketMessage(payload);
  const emitTyping = (roomId, isTyping) => sendTyping(roomId, isTyping);
  const emitReaction = (msgId, emoji, roomId) => sendReaction(msgId, emoji, roomId);
  const emitReadReceipt = (roomId, otherUserId) => sendReadReceipt(roomId, otherUserId);
  const emitAiMessage = (prompt, roomId) => sendAiMessage(prompt, roomId);

  return (
    <SocketContext.Provider
      value={{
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
      }}
    >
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