import { useState, useEffect, useRef, useCallback } from "react";
import { useSocket } from "../../context/SocketContext";
import { getMessages } from "../../utils/api";
import api from "../../utils/api";
import RoomHeader from "./RoomHeader";
import MessageBubble from "./MessageBubble";
import MessageInput from "./MessageInput";

const S = `
  .cw-root {
    display: flex; flex-direction: column;
    height: 100%; width: 100%;
    overflow: hidden;
    position: relative;
    min-width: 0;
    background-color: #0d0b14;
    background-image:
      repeating-linear-gradient(
        45deg,
        transparent, transparent 28px,
        rgba(251,146,60,0.022) 28px, rgba(251,146,60,0.022) 29px
      ),
      repeating-linear-gradient(
        -45deg,
        transparent, transparent 28px,
        rgba(251,146,60,0.022) 28px, rgba(251,146,60,0.022) 29px
      );
  }
  .cw-root::before {
    content: '';
    position: absolute; inset: 0;
    background-image: radial-gradient(circle, rgba(251,146,60,0.07) 1px, transparent 1px);
    background-size: 28px 28px;
    background-position: 14px 14px;
    pointer-events: none; z-index: 0;
  }
  [data-theme="light"] .cw-root {
    background-color: #e8dcc8;
    background-image:
      repeating-linear-gradient(
        45deg,
        transparent, transparent 28px,
        rgba(120,80,20,0.04) 28px, rgba(120,80,20,0.04) 29px
      ),
      repeating-linear-gradient(
        -45deg,
        transparent, transparent 28px,
        rgba(120,80,20,0.04) 28px, rgba(120,80,20,0.04) 29px
      );
  }
  [data-theme="light"] .cw-root::before {
    background-image: radial-gradient(circle, rgba(120,80,20,0.1) 1px, transparent 1px);
  }

  .cw-messages {
    flex: 1; overflow-y: auto; overflow-x: hidden;
    padding: 16px 8px 8px 16px;
    display: flex; flex-direction: column; gap: 2px;
    position: relative; z-index: 1;
    scrollbar-width: thin;
    scrollbar-color: rgba(251,146,60,0.2) transparent;
  }
  .cw-messages::-webkit-scrollbar { width: 4px; }
  .cw-messages::-webkit-scrollbar-track { background: transparent; }
  .cw-messages::-webkit-scrollbar-thumb { background: rgba(251,146,60,0.2); border-radius: 2px; }

  .cw-row { display: flex; width: 100%; margin-bottom: 2px; }
  .cw-row--me   { justify-content: flex-end; }
  .cw-row--them { justify-content: flex-start; }
  .cw-row--sender-change { margin-top: 8px; }

  .cw-date-sep {
    display: flex; align-items: center; gap: 10px;
    margin: 10px 0 6px; user-select: none;
  }
  .cw-date-sep-line {
    flex: 1; height: 1px;
    background: linear-gradient(90deg, transparent, var(--border), transparent);
  }
  .cw-date-sep-label {
    font-size: 0.68rem; font-weight: 600; color: var(--text3);
    background: var(--surface2); border: 1px solid var(--border);
    border-radius: 10px; padding: 2px 10px; letter-spacing: 0.04em;
  }

  .cw-pinned {
    display: flex; align-items: center; gap: 8px;
    background: rgba(251,146,60,0.06);
    border-bottom: 1px solid rgba(251,146,60,0.15);
    padding: 6px 16px; font-size: 0.78rem;
    flex-shrink: 0; z-index: 5; cursor: pointer;
    transition: background 0.15s;
  }
  .cw-pinned:hover { background: rgba(251,146,60,0.1); }
  .cw-pinned-text {
    flex: 1; min-width: 0; white-space: nowrap;
    overflow: hidden; text-overflow: ellipsis; color: var(--text2);
  }

  .cw-typing { display: flex; align-items: center; gap: 8px; padding: 4px 2px 4px 4px; margin-bottom: 4px; }
  .cw-typing-pill {
    display: flex; align-items: center; gap: 6px;
    background: var(--surface2); border: 1px solid var(--border);
    border-radius: 18px 18px 18px 4px;
    padding: 6px 12px; font-size: 0.78rem; color: var(--text3);
    animation: cwFade 0.2s ease;
  }
  .cw-typing-dots { display: flex; gap: 3px; align-items: center; }
  .cw-typing-dot {
    width: 5px; height: 5px; border-radius: 50%;
    background: var(--text3);
    animation: cwBounce 1.2s ease-in-out infinite;
  }
  .cw-typing-dot:nth-child(2) { animation-delay: 0.2s; }
  .cw-typing-dot:nth-child(3) { animation-delay: 0.4s; }
  @keyframes cwBounce {
    0%,60%,100% { transform: translateY(0); }
    30%          { transform: translateY(-5px); }
  }
  @keyframes cwFade { from { opacity: 0; } to { opacity: 1; } }

  .cw-empty {
    flex: 1; display: flex; flex-direction: column;
    align-items: center; justify-content: center;
    gap: 12px; color: var(--text3); user-select: none;
  }
  .cw-empty-icon  { font-size: 3rem; opacity: 0.35; }
  .cw-empty-title { font-family: 'Syne', sans-serif; font-size: 1.1rem; font-weight: 600; color: var(--text2); }
  .cw-empty-sub   { font-size: 0.82rem; text-align: center; }

  .cw-load-more {
    align-self: center;
    background: var(--surface2); border: 1px solid var(--border);
    border-radius: 20px; padding: 5px 16px;
    font-size: 0.78rem; color: var(--text3);
    cursor: pointer; transition: all 0.15s; margin-bottom: 8px;
  }
  .cw-load-more:hover { background: var(--surface3); color: var(--text2); }

  .cw-scroll-btn {
    position: absolute; bottom: 80px; right: 16px;
    width: 32px; height: 32px;
    background: var(--surface2); border: 1px solid var(--border);
    border-radius: 50%;
    display: flex; align-items: center; justify-content: center;
    cursor: pointer; color: var(--text2); font-size: 0.9rem;
    box-shadow: 0 2px 12px rgba(0,0,0,0.4);
    transition: all 0.15s; z-index: 10;
  }
  .cw-scroll-btn:hover { background: var(--surface3); transform: translateY(-2px) scale(1.08); }

  .cw-search-bar {
    display: flex; align-items: center; gap: 8px;
    padding: 6px 14px;
    background: var(--surface2);
    border-bottom: 1px solid var(--border);
    flex-shrink: 0; z-index: 5;
  }
  .cw-search-input {
    flex: 1; background: var(--surface);
    border: 1px solid var(--border); border-radius: 8px;
    padding: 6px 10px; color: var(--text);
    font-size: 0.82rem; outline: none; font-family: inherit;
  }
  .cw-search-input:focus { border-color: rgba(251,146,60,0.4); }
  .cw-search-nav { display: flex; gap: 4px; align-items: center; font-size: 0.75rem; color: var(--text3); }
  .cw-search-nav button {
    background: var(--surface3); border: none; border-radius: 5px;
    color: var(--text2); cursor: pointer; padding: 3px 7px; font-size: 0.8rem;
  }
  .cw-search-nav button:hover { background: var(--amber); color: #000; }
`;

function formatDate(ts) {
  if (!ts) return "";
  const d = new Date(ts), today = new Date(), yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  if (d.toDateString() === today.toDateString()) return "Today";
  if (d.toDateString() === yesterday.toDateString()) return "Yesterday";
  return d.toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" });
}
function sameDay(a, b) {
  if (!a || !b) return false;
  return new Date(a).toDateString() === new Date(b).toDateString();
}

function canonicalDmRoom(a, b) {
  const [lo, hi] = [Number(a), Number(b)].sort((x, y) => x - y);
  return `dm_${lo}_${hi}`;
}
function getRoomId(room, currentUser) {
  if (room?.group_id)                      return `group_${room.group_id}`;
  if (room?.room_id?.startsWith("group_")) return String(room.room_id);
  const otherId = room?.other_user?.user_id ?? room?.user_id ?? null;
  const myId    = currentUser?.user_id ?? null;
  if (otherId !== null && myId !== null && Number(otherId) !== Number(myId)) {
    return canonicalDmRoom(myId, otherId);
  }
  if (room?.room_id) return String(room.room_id);
  return null;
}
function getOtherUserId(room, currentUser) {
  if (room?.other_user?.user_id) return room.other_user.user_id;
  if (room?.user_id)             return room.user_id;
  const rid = String(room?.room_id || "");
  if (rid.startsWith("dm_")) {
    const parts = rid.replace("dm_", "").split("_");
    if (parts.length === 2) {
      const myId = Number(currentUser?.user_id);
      const a = Number(parts[0]), b = Number(parts[1]);
      return a === myId ? b : a;
    }
    return parseInt(parts[0]);
  }
  return null;
}

export default function ChatWindow({ room, currentUser, onProfileClick }) {
  const { socket, emitReaction } = useSocket();
  const [messages, setMessages]       = useState([]);
  const [loading, setLoading]         = useState(false);
  const [page, setPage]               = useState(1);
  const [hasMore, setHasMore]         = useState(true);
  const [replyTo, setReplyTo]         = useState(null);
  const [typingUsers, setTypingUsers] = useState([]);
  const [atBottom, setAtBottom]       = useState(true);
  const [showSearch, setShowSearch]   = useState(false);
  const [searchQ, setSearchQ]         = useState("");
  const [searchIdx, setSearchIdx]     = useState(0);

  const bottomRef  = useRef(null);
  const listRef    = useRef(null);
  const prevRoomId = useRef(null);
  const searchRef  = useRef(null);

  const roomId      = getRoomId(room, currentUser);
  const otherUserId = getOtherUserId(room, currentUser);
  const isGroup     = !!(room?.group_id || String(room?.room_id || "").startsWith("group_"));

  useEffect(() => {
    if (!socket || !roomId) return;
    socket.emit("join_room", { room_id: roomId });
  }, [socket, roomId]);

  const loadMessages = useCallback(async (p = 1, append = false) => {
    if (!roomId) return;
    setLoading(true);
    try {
      let msgs = [];
      if (isGroup) {
        const groupId = room.group_id || parseInt(roomId.replace("group_", ""));
        const res = await api.get(`/messages/groups/${groupId}/messages`, { params: { page: p } });
        msgs = Array.isArray(res.data) ? res.data : (res.data?.messages || []);
      } else {
        const res = await getMessages(otherUserId, p);
        msgs = Array.isArray(res.data) ? res.data : (res.data?.messages || []);
      }
      if (append) setMessages(prev => [...msgs, ...prev]);
      else setMessages(msgs);
      setHasMore(msgs.length >= 50);
    } catch (e) { console.error("load messages:", e); }
    finally { setLoading(false); }
  }, [roomId, otherUserId, isGroup]);

  useEffect(() => {
    if (!roomId || prevRoomId.current === roomId) return;
    prevRoomId.current = roomId;
    setMessages([]); setPage(1); setHasMore(true);
    setReplyTo(null); setTypingUsers([]);
    setShowSearch(false); setSearchQ("");
    loadMessages(1, false);
  }, [roomId, loadMessages]);

  useEffect(() => {
    if (!socket) return;

    const getMessageRoom = (msg) => {
      if (msg.room_id) return String(msg.room_id);
      if (msg.group_id) return `group_${msg.group_id}`;
      if (msg.sender_id && msg.receiver_id) return canonicalDmRoom(msg.sender_id, msg.receiver_id);
      return null;
    };

    const onNewMsg = (msg) => {
      const msgRoom = getMessageRoom(msg);
      if (msgRoom !== roomId) return;
      const myId = Number(currentUser?.user_id);
      setMessages(prev => {
        const optIdx = prev.findIndex(m => m.optimistic_id && m.optimistic_id === msg.optimistic_id);
        if (optIdx >= 0) { const next = [...prev]; next[optIdx] = { ...msg }; return next; }
        if (msg.msg_id && prev.find(m => m.msg_id === msg.msg_id)) return prev;
        if (Number(msg.sender_id) === myId) {
          const pendingIdx = prev.findIndex(m => !m.msg_id && m.optimistic_id && m.content === msg.content);
          if (pendingIdx >= 0) { const next = [...prev]; next[pendingIdx] = { ...msg }; return next; }
        }
        return [...prev, msg];
      });
    };

    const onTyping = ({ user_id, is_typing, username, room_id }) => {
      if (String(room_id) !== roomId || user_id === currentUser?.user_id) return;
      const label = username || `User ${user_id}`;
      setTypingUsers(prev =>
        is_typing ? (prev.includes(label) ? prev : [...prev, label]) : prev.filter(u => u !== label)
      );
    };

    const onReaction = ({ msg_id, emoji, user_id, action }) => {
      setMessages(prev => prev.map(m => {
        if (m.msg_id !== msg_id) return m;
        const r = m.reactions || [];
        return action === "removed"
          ? { ...m, reactions: r.filter(x => !(x.user_id === user_id && x.emoji === emoji)) }
          : { ...m, reactions: [...r.filter(x => !(x.user_id === user_id && x.emoji === emoji)), { user_id, emoji }] };
      }));
    };

    const onDeleted = ({ msg_id }) =>
      setMessages(prev => prev.map(m => m.msg_id === msg_id ? { ...m, is_deleted: true } : m));

    const onEdited = (updated) =>
      setMessages(prev => prev.map(m => m.msg_id === updated.msg_id ? { ...m, ...updated } : m));

    socket.on("new_message",     onNewMsg);
    socket.on("user_typing",     onTyping);
    socket.on("reaction_added",  onReaction);
    socket.on("message_deleted", onDeleted);
    socket.on("message_edited",  onEdited);

    return () => {
      socket.off("new_message",     onNewMsg);
      socket.off("user_typing",     onTyping);
      socket.off("reaction_added",  onReaction);
      socket.off("message_deleted", onDeleted);
      socket.off("message_edited",  onEdited);
    };
  }, [socket, roomId, currentUser]);

  useEffect(() => {
    if (atBottom) bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, atBottom]);

  useEffect(() => {
    if (showSearch) setTimeout(() => searchRef.current?.focus(), 50);
  }, [showSearch]);

  const handleScroll = () => {
    const el = listRef.current;
    if (!el) return;
    setAtBottom(el.scrollHeight - el.scrollTop - el.clientHeight < 60);
    if (el.scrollTop < 80 && hasMore && !loading) {
      const next = page + 1; setPage(next); loadMessages(next, true);
    }
  };

  const handleDelete = (msgId, mode) => {
    if (mode === "everyone") {
      setMessages(prev => prev.map(m => m.msg_id === msgId ? { ...m, is_deleted: true } : m));
    } else {
      setMessages(prev => prev.filter(m => m.msg_id !== msgId));
    }
  };

  const handleReact = (msgId, emoji) => {
    if (!emoji || !roomId) return;
    emitReaction?.(msgId, emoji, roomId);
  };

  const handleMessageSent = (optimistic) => {
  setMessages(prev => [...prev, optimistic]);
};

  const searchResults = searchQ.trim()
    ? messages.map((m, i) => ({ i, content: m.content || "" }))
               .filter(({ content }) => content.toLowerCase().includes(searchQ.toLowerCase()))
    : [];

  const goSearch = (dir) => {
    if (!searchResults.length) return;
    const next = (searchIdx + dir + searchResults.length) % searchResults.length;
    setSearchIdx(next);
    const el = listRef.current;
    if (el) {
      const items = el.querySelectorAll("[data-msg-index]");
      items[searchResults[next].i]?.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  };

  const grouped = [];
  messages.forEach((msg, i) => {
    const ts           = msg.timestamp || msg.created_at;
    const prevTs       = messages[i - 1]?.timestamp || messages[i - 1]?.created_at;
    const prevSenderId = messages[i - 1]?.sender_id;
    if (!sameDay(ts, prevTs)) {
      grouped.push({ type: "separator", date: formatDate(ts), key: `sep-${i}` });
    }
    grouped.push({
      type: "message", msg, msgIndex: i,
      senderChanged: i === 0 || msg.sender_id !== prevSenderId,
      key: msg.msg_id || msg.optimistic_id || i,
    });
  });

  if (!room) return null;

  const roomName = room.name || room.group_name || room.other_user?.username || room.username || "";

  return (
    <>
      <style>{S}</style>
      <div className="cw-root">
        <RoomHeader
          room={room}
          onProfileClick={onProfileClick}
          onSearch={() => setShowSearch(v => !v)}
        />

        {showSearch && (
          <div className="cw-search-bar">
            <input
              ref={searchRef}
              className="cw-search-input"
              value={searchQ}
              onChange={e => { setSearchQ(e.target.value); setSearchIdx(0); }}
              placeholder="Search messages…"
              onKeyDown={e => {
                if (e.key === "Enter") goSearch(e.shiftKey ? -1 : 1);
                if (e.key === "Escape") { setShowSearch(false); setSearchQ(""); }
              }}
            />
            <div className="cw-search-nav">
              {searchQ && (
                <span style={{ marginRight: 4 }}>
                  {searchResults.length > 0 ? `${searchIdx + 1}/${searchResults.length}` : "No results"}
                </span>
              )}
              <button onClick={() => goSearch(-1)}>↑</button>
              <button onClick={() => goSearch(1)}>↓</button>
              <button onClick={() => { setShowSearch(false); setSearchQ(""); }}>✕</button>
            </div>
          </div>
        )}

        {room.pinned_message && (
          <div className="cw-pinned">
            📌&nbsp;<span className="cw-pinned-text">{room.pinned_message}</span>
          </div>
        )}

        <div className="cw-messages" ref={listRef} onScroll={handleScroll}>
          {hasMore && !loading && (
            <button className="cw-load-more" onClick={() => {
              const next = page + 1; setPage(next); loadMessages(next, true);
            }}>Load older messages</button>
          )}

          {loading && page === 1 && (
            <div style={{ alignSelf: "center", color: "var(--text3)", fontSize: "0.8rem", padding: "20px 0" }}>
              <span style={{ display: "flex", gap: 4 }}>
                {[0, 1, 2].map(i => (
                  <span key={i} style={{
                    width: 6, height: 6, borderRadius: "50%",
                    background: "var(--text3)", display: "inline-block",
                    animation: `cwBounce 1.2s ease-in-out ${i * 0.2}s infinite`,
                  }} />
                ))}
              </span>
            </div>
          )}

          {!loading && messages.length === 0 && (
            <div className="cw-empty">
              <div className="cw-empty-icon">👋</div>
              <div className="cw-empty-title">No messages yet</div>
              <div className="cw-empty-sub">Say hello and start the conversation!</div>
            </div>
          )}

          {grouped.map(item => {
            if (item.type === "separator") return (
              <div className="cw-date-sep" key={item.key}>
                <div className="cw-date-sep-line" />
                <span className="cw-date-sep-label">{item.date}</span>
                <div className="cw-date-sep-line" />
              </div>
            );

            const msg     = item.msg;
            const isMe    = Number(msg.sender_id) === Number(currentUser?.user_id);
            const isMatch = searchQ && (msg.content || "").toLowerCase().includes(searchQ.toLowerCase());

            return (
              <div
                key={item.key}
                data-msg-index={item.msgIndex}
                className={[
                  "cw-row",
                  isMe ? "cw-row--me" : "cw-row--them",
                  item.senderChanged ? "cw-row--sender-change" : "",
                ].join(" ")}
                style={isMatch ? { outline: "1px solid rgba(251,146,60,0.4)", borderRadius: 10 } : {}}
              >
                <MessageBubble
                  message={msg}
                  isMe={isMe}
                  currentUser={currentUser}
                  showSender={isGroup && !isMe}
                  onReply={setReplyTo}
                  onReact={handleReact}
                  onDelete={handleDelete}
                />
              </div>
            );
          })}

          {typingUsers.length > 0 && (
            <div className="cw-typing">
              <div className="cw-typing-pill">
                <div className="cw-typing-dots">
                  <div className="cw-typing-dot" />
                  <div className="cw-typing-dot" />
                  <div className="cw-typing-dot" />
                </div>
                <span>
                  {typingUsers.slice(0, 2).join(", ")}
                  {typingUsers.length > 2 ? ` +${typingUsers.length - 2}` : ""}
                  {typingUsers.length === 1 ? " is" : " are"} typing…
                </span>
              </div>
            </div>
          )}

          <div ref={bottomRef} />
        </div>

        {!atBottom && (
          <button
            className="cw-scroll-btn"
            onClick={() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); setAtBottom(true); }}
            title="Jump to bottom"
          >↓</button>
        )}

        <MessageInput
  roomId={roomId}
  replyTo={replyTo}
  onReplyCancel={() => setReplyTo(null)}
  onMessageSent={handleMessageSent}
  placeholder={`Message ${roomName}…`}
  currentUser={currentUser}
/>
      </div>
    </>
  );
}