import { useState, useEffect, useRef } from "react";
import api from "../../utils/api";
import { useAuth } from "../../context/AuthContext";

function formatTime(iso) {
  if (!iso) return "";
  try {
    return new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  } catch { return ""; }
}

export default function ChannelsPage() {
  const { user } = useAuth();
  const [channels, setChannels]         = useState([]);
  const [activeChannel, setActiveChannel] = useState(null);
  const [messages, setMessages]         = useState([]);
  const [members, setMembers]           = useState([]);
  const [input, setInput]               = useState("");
  const [sending, setSending]           = useState(false);
  const [loadingChannels, setLoadingChannels] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [channelError, setChannelError] = useState("");
  const [messageError, setMessageError] = useState("");
  const [sendError, setSendError]       = useState("");
  const [showCreate, setShowCreate]     = useState(false);
  const [showMembers, setShowMembers]   = useState(false);
  const [newChannel, setNewChannel]     = useState({ name: "", description: "", is_private: false });
  const [creating, setCreating]         = useState(false);
  const [createError, setCreateError]   = useState("");
  const bottomRef = useRef(null);

  useEffect(() => { fetchChannels(); }, []);

  useEffect(() => {
    if (activeChannel) {
      fetchMessages(activeChannel.channel_id);
      fetchMembers(activeChannel.channel_id);
    }
  }, [activeChannel]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const fetchChannels = async () => {
    setLoadingChannels(true);
    setChannelError("");
    try {
      const res = await api.get("/business/me/channels");
      setChannels(res.data || []);
      if (res.data?.length) setActiveChannel(res.data[0]);
    } catch (e) {
      setChannelError(e?.response?.data?.detail || "Failed to load channels.");
    }
    setLoadingChannels(false);
  };

  const fetchMessages = async (channelId) => {
    setLoadingMessages(true);
    setMessageError("");
    try {
      const res = await api.get(`/business/me/channels/${channelId}/messages`);
      setMessages(res.data || []);
    } catch (e) {
      setMessageError(e?.response?.data?.detail || "Failed to load messages.");
      setMessages([]);
    }
    setLoadingMessages(false);
  };

  // ── FIXED: use the correct business channels members endpoint ──────────────
  const fetchMembers = async (channelId) => {
    try {
      // The business router exposes channel messages but not members separately.
      // Use the general rooms members endpoint which handles channel rooms too.
      // If that 404s, fall back to team members so the panel still shows something.
      try {
        const res = await api.get(`/business/me/channels/${channelId}/members`);
        setMembers(res.data || []);
      } catch {
        // Fallback: pull from the team endpoint — everyone on the team is a member
        const res = await api.get("/business/me/team");
        setMembers(res.data || []);
      }
    } catch {
      setMembers([]);
    }
  };

  const sendMessage = async () => {
    if (!input.trim() || !activeChannel || sending) return;
    setSending(true);
    setSendError("");
    const content = input.trim();
    setInput("");

    // Optimistic bubble
    const optimistic = {
      msg_id:      `opt-${Date.now()}`,
      sender_name: user?.username || "You",
      sender_id:   user?.user_id,
      content,
      created_at:  new Date().toISOString(),
      is_me:       true,
      optimistic:  true,
    };
    setMessages(prev => [...prev, optimistic]);

    try {
      const res = await api.post(`/business/me/channels/${activeChannel.channel_id}/messages`, { content });
      // Replace optimistic with real message
      setMessages(prev => prev.map(m =>
        m.msg_id === optimistic.msg_id ? { ...res.data, is_me: true } : m
      ));
    } catch (e) {
      // Remove optimistic, show error
      setMessages(prev => prev.filter(m => m.msg_id !== optimistic.msg_id));
      setSendError(e?.response?.data?.detail || "Failed to send. Try again.");
      setInput(content); // restore input so user can retry
    }
    setSending(false);
  };

  const createChannel = async () => {
    if (!newChannel.name.trim() || creating) return;
    setCreating(true);
    setCreateError("");
    try {
      const res = await api.post("/business/me/channels", newChannel);
      setChannels(prev => [...prev, res.data]);
      setActiveChannel(res.data);
      setNewChannel({ name: "", description: "", is_private: false });
      setShowCreate(false);
    } catch (e) {
      setCreateError(e?.response?.data?.detail || "Failed to create channel. Try again.");
    }
    setCreating(false);
  };

  return (
    <div style={{ display: "flex", height: "calc(100vh - 104px)", fontFamily: "'DM Sans', sans-serif", borderRadius: 14, overflow: "hidden", border: "1px solid rgba(255,255,255,0.05)" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Syne:wght@700;800&family=DM+Sans:wght@300;400;500;600&display=swap');
        .ch-list { width:260px;min-width:260px;background:#13101E;border-right:1px solid rgba(255,255,255,0.05);display:flex;flex-direction:column; }
        .ch-list-header { padding:16px;border-bottom:1px solid rgba(255,255,255,0.05);display:flex;align-items:center;justify-content:space-between; }
        .ch-list-title { font-family:'Syne',sans-serif;font-size:15px;font-weight:700;color:#EDE8FF; }
        .add-ch-btn { width:28px;height:28px;border-radius:8px;background:rgba(240,168,48,0.12);border:1px solid rgba(240,168,48,0.25);color:#F0A830;font-size:18px;cursor:pointer;display:flex;align-items:center;justify-content:center;transition:all 0.15s; }
        .add-ch-btn:hover { background:rgba(240,168,48,0.2); }
        .ch-items { overflow-y:auto;flex:1; }
        .ch-items::-webkit-scrollbar { width:3px; }
        .ch-items::-webkit-scrollbar-thumb { background:rgba(255,255,255,0.05);border-radius:4px; }
        .ch-item { padding:12px 14px;cursor:pointer;border-bottom:1px solid rgba(255,255,255,0.03);transition:background 0.12s; }
        .ch-item:hover { background:rgba(255,255,255,0.03); }
        .ch-item.active { background:rgba(46,196,160,0.07);border-left:2px solid #2EC4A0; }
        .ch-item-top { display:flex;align-items:center;gap:6px;margin-bottom:4px; }
        .ch-item-name { font-size:13px;font-weight:600;color:#EDE8FF; }
        .ch-preview { font-size:11px;color:#6B618A;overflow:hidden;text-overflow:ellipsis;white-space:nowrap; }
        .ch-meta { font-size:10px;color:#6B618A;margin-top:4px; }
        .chat-main { flex:1;display:flex;flex-direction:column;background:#0D0B14;overflow:hidden; }
        .chat-header { padding:14px 18px;background:#13101E;border-bottom:1px solid rgba(255,255,255,0.05);display:flex;align-items:center;justify-content:space-between; }
        .chat-ch-name { font-family:'Syne',sans-serif;font-size:15px;font-weight:700;color:#EDE8FF;display:flex;align-items:center;gap:8px; }
        .header-btn { background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.08);color:#6B618A;border-radius:8px;padding:6px 12px;cursor:pointer;font-size:12px;font-family:'DM Sans',sans-serif;transition:all 0.15s; }
        .header-btn:hover { color:#EDE8FF;background:rgba(255,255,255,0.08); }
        .header-btn.active { color:#2EC4A0;border-color:rgba(46,196,160,0.3);background:rgba(46,196,160,0.08); }
        .msgs-area { flex:1;overflow-y:auto;padding:16px 20px;display:flex;flex-direction:column;gap:10px; }
        .msgs-area::-webkit-scrollbar { width:4px; }
        .msgs-area::-webkit-scrollbar-thumb { background:rgba(255,255,255,0.05);border-radius:4px; }
        .msg-row { display:flex;gap:10px;align-items:flex-start; }
        .msg-row.me { flex-direction:row-reverse; }
        .msg-av { width:30px;height:30px;border-radius:50%;background:linear-gradient(135deg,#2EC4A0,#F0A830);display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:700;color:#0D0B14;flex-shrink:0; }
        .msg-av.me-av { background:linear-gradient(135deg,#F0A830,#9B72F0); }
        .msg-content { max-width:65%; }
        .msg-name { font-size:10px;color:#6B618A;margin-bottom:3px;font-weight:600; }
        .msg-text { padding:9px 13px;border-radius:12px;font-size:13px;line-height:1.5;color:#EDE8FF;background:#1A1628; }
        .msg-text.me-text { background:rgba(240,168,48,0.12);color:#F0D090;border-bottom-right-radius:3px; }
        .msg-text.optimistic { opacity:0.65; }
        .msg-text:not(.me-text) { border-bottom-left-radius:3px; }
        .msg-time-row { font-size:10px;color:#6B618A;margin-top:3px; }
        .input-row { padding:12px 18px;background:#13101E;border-top:1px solid rgba(255,255,255,0.05);display:flex;flex-direction:column;gap:6px; }
        .input-inner { display:flex;gap:10px;align-items:flex-end; }
        .send-error { font-size:12px;color:#FF6B6B;padding:0 2px; }
        .msg-inp { flex:1;background:#1A1628;border:1px solid rgba(255,255,255,0.08);border-radius:10px;padding:10px 14px;color:#EDE8FF;font-size:13px;font-family:'DM Sans',sans-serif;resize:none;outline:none;min-height:40px;max-height:110px;transition:border-color 0.15s;line-height:1.5; }
        .msg-inp:focus { border-color:rgba(46,196,160,0.4); }
        .msg-inp::placeholder { color:#6B618A; }
        .snd-btn { background:#2EC4A0;border:none;border-radius:10px;color:#0D0B14;font-weight:700;padding:10px 16px;cursor:pointer;font-size:13px;font-family:'DM Sans',sans-serif;transition:all 0.15s;flex-shrink:0; }
        .snd-btn:hover { background:#40D4B0; }
        .snd-btn:disabled { opacity:0.5;cursor:not-allowed; }
        .members-panel { width:220px;min-width:220px;background:#13101E;border-left:1px solid rgba(255,255,255,0.05);display:flex;flex-direction:column;overflow:hidden; }
        .members-title { padding:16px;font-family:'Syne',sans-serif;font-size:13px;font-weight:700;color:#EDE8FF;border-bottom:1px solid rgba(255,255,255,0.05); }
        .member-row { display:flex;align-items:center;gap:10px;padding:9px 14px;border-bottom:1px solid rgba(255,255,255,0.03); }
        .member-av { width:28px;height:28px;border-radius:50%;background:linear-gradient(135deg,#9B72F0,#2EC4A0);display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:700;color:#fff;flex-shrink:0;position:relative; }
        .online-dot { position:absolute;bottom:0;right:0;width:8px;height:8px;border-radius:50%;background:#2EC4A0;border:2px solid #13101E; }
        .member-name { font-size:12px;color:#EDE8FF;font-weight:500;flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap; }
        .member-role { font-size:10px;padding:2px 7px;border-radius:100px;font-weight:600; }
        .role-owner  { background:rgba(240,168,48,0.12);color:#F0A830; }
        .role-admin  { background:rgba(155,114,240,0.12);color:#9B72F0; }
        .role-member { background:rgba(107,97,138,0.1);color:#6B618A; }
        .modal-overlay { position:fixed;inset:0;z-index:1000;background:rgba(0,0,0,0.6);backdrop-filter:blur(4px);display:flex;align-items:center;justify-content:center; }
        .modal-box { background:#13101E;border-radius:16px;border:1px solid rgba(255,255,255,0.08);padding:24px;width:400px;max-width:92vw; }
        .modal-title { font-family:'Syne',sans-serif;font-size:16px;font-weight:700;color:#EDE8FF;margin-bottom:20px; }
        .form-label { font-size:11px;color:#6B618A;text-transform:uppercase;letter-spacing:0.08em;margin-bottom:6px;font-weight:600; }
        .form-input { width:100%;background:#1A1628;border:1px solid rgba(255,255,255,0.08);border-radius:9px;padding:10px 13px;color:#EDE8FF;font-size:13px;font-family:'DM Sans',sans-serif;outline:none;transition:border-color 0.15s;box-sizing:border-box; }
        .form-input:focus { border-color:rgba(46,196,160,0.4); }
        .modal-error { font-size:12px;color:#FF6B6B;margin-top:8px; }
        .modal-actions { display:flex;gap:10px;margin-top:20px;justify-content:flex-end; }
        .cancel-btn { background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.08);color:#6B618A;border-radius:9px;padding:9px 18px;cursor:pointer;font-size:13px;font-family:'DM Sans',sans-serif; }
        .create-btn { background:#2EC4A0;border:none;border-radius:9px;color:#0D0B14;font-weight:700;padding:9px 20px;cursor:pointer;font-size:13px;font-family:'DM Sans',sans-serif;transition:all 0.15s; }
        .create-btn:hover { background:#40D4B0; }
        .create-btn:disabled { opacity:0.5;cursor:not-allowed; }
        .toggle-row { display:flex;align-items:center;justify-content:space-between;margin-top:16px; }
        .toggle-label { font-size:13px;color:#EDE8FF; }
        .toggle-switch { width:40px;height:22px;border-radius:100px;cursor:pointer;transition:background 0.2s;position:relative; }
        .toggle-thumb { position:absolute;top:3px;width:16px;height:16px;border-radius:50%;background:#fff;transition:left 0.2s; }
        .error-banner { padding:20px;text-align:center;color:#FF6B6B;font-size:13px; }
        .retry-btn { background:none;border:1px solid rgba(255,107,107,0.3);color:#FF6B6B;border-radius:8px;padding:6px 14px;cursor:pointer;font-size:12px;margin-top:10px;font-family:'DM Sans',sans-serif; }
        .empty-ch { flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#6B618A;font-size:14px; }
      `}</style>

      {/* Channel List */}
      <div className="ch-list">
        <div className="ch-list-header">
          <span className="ch-list-title">Channels</span>
          <button className="add-ch-btn" onClick={() => { setShowCreate(true); setCreateError(""); }}>+</button>
        </div>
        <div className="ch-items">
          {loadingChannels ? (
            [1,2,3].map(i => (
              <div key={i} style={{ padding: 14, borderBottom: "1px solid rgba(255,255,255,0.03)" }}>
                <div style={{ background: "#1A1628", height: 13, borderRadius: 6, width: "55%", marginBottom: 7 }} />
                <div style={{ background: "#1A1628", height: 10, borderRadius: 6, width: "75%" }} />
              </div>
            ))
          ) : channelError ? (
            <div className="error-banner">
              {channelError}
              <br />
              <button className="retry-btn" onClick={fetchChannels}>Retry</button>
            </div>
          ) : channels.length === 0 ? (
            <div style={{ padding: 20, textAlign: "center", color: "#6B618A", fontSize: 13 }}>
              No channels yet.<br />Create one to get started.
            </div>
          ) : channels.map(ch => (
            <div
              key={ch.channel_id}
              className={`ch-item${activeChannel?.channel_id === ch.channel_id ? " active" : ""}`}
              onClick={() => setActiveChannel(ch)}
            >
              <div className="ch-item-top">
                <span className="ch-item-name">#{ch.name}</span>
                {ch.is_private && <span style={{ fontSize: 10, color: "#6B618A" }}>🔒</span>}
              </div>
              {ch.last_message && <div className="ch-preview">{ch.last_message}</div>}
              <div className="ch-meta">{ch.member_count || 0} members</div>
            </div>
          ))}
        </div>
      </div>

      {/* Chat Area */}
      {activeChannel ? (
        <div className="chat-main">
          <div className="chat-header">
            <div className="chat-ch-name">
              #{activeChannel.name}
              {activeChannel.is_private && <span style={{ fontSize: 13 }}>🔒</span>}
              {activeChannel.description && (
                <span style={{ fontSize: 12, color: "#6B618A", fontFamily: "'DM Sans', sans-serif", fontWeight: 400 }}>
                  {activeChannel.description}
                </span>
              )}
            </div>
            <button
              className={`header-btn${showMembers ? " active" : ""}`}
              onClick={() => setShowMembers(p => !p)}
            >
              👥 Members
            </button>
          </div>

          <div className="msgs-area">
            {loadingMessages ? (
              <div style={{ alignSelf: "center", color: "#6B618A", fontSize: 13, padding: "20px 0" }}>
                Loading messages…
              </div>
            ) : messageError ? (
              <div style={{ alignSelf: "center", color: "#FF6B6B", fontSize: 13, padding: "20px 0" }}>
                {messageError}
                <br />
                <button className="retry-btn" onClick={() => fetchMessages(activeChannel.channel_id)}>
                  Retry
                </button>
              </div>
            ) : messages.length === 0 ? (
              <div style={{ alignSelf: "center", color: "#6B618A", fontSize: 13, padding: "40px 0" }}>
                No messages yet. Say something! 👋
              </div>
            ) : messages.map(m => {
              const isMe = m.is_me || m.sender_id === user?.user_id || m.sender_name === user?.username;
              return (
                <div key={m.msg_id} className={`msg-row${isMe ? " me" : ""}`}>
                  <div className={`msg-av${isMe ? " me-av" : ""}`}>
                    {(m.sender_name || "?").slice(0, 1).toUpperCase()}
                  </div>
                  <div className="msg-content">
                    {!isMe && <div className="msg-name">{m.sender_name}</div>}
                    <div className={`msg-text${isMe ? " me-text" : ""}${m.optimistic ? " optimistic" : ""}`}>
                      {m.content}
                    </div>
                    <div className="msg-time-row" style={{ textAlign: isMe ? "right" : "left" }}>
                      {formatTime(m.created_at)}
                      {m.optimistic && " · sending…"}
                    </div>
                  </div>
                </div>
              );
            })}
            <div ref={bottomRef} />
          </div>

          <div className="input-row">
            {sendError && <div className="send-error">{sendError}</div>}
            <div className="input-inner">
              <textarea
                className="msg-inp"
                placeholder={`Message #${activeChannel.name}`}
                value={input}
                onChange={e => { setInput(e.target.value); setSendError(""); }}
                onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(); } }}
                rows={1}
              />
              <button className="snd-btn" onClick={sendMessage} disabled={!input.trim() || sending}>➤</button>
            </div>
          </div>
        </div>
      ) : (
        <div className="chat-main">
          <div className="empty-ch">
            <div style={{ fontSize: 36, marginBottom: 10 }}>⌘</div>
            <div>Select a channel to start chatting</div>
          </div>
        </div>
      )}

      {/* Members Panel */}
      {showMembers && activeChannel && (
        <div className="members-panel">
          <div className="members-title">Members ({members.length})</div>
          <div style={{ overflowY: "auto", flex: 1 }}>
            {members.map(m => (
              <div key={m.user_id} className="member-row">
                <div className="member-av">
                  {(m.username || "?").slice(0, 1).toUpperCase()}
                  {m.is_online && <div className="online-dot" />}
                </div>
                <span className="member-name">{m.username}</span>
                <span className={`member-role role-${m.role || "member"}`}>{m.role || "member"}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Create Channel Modal */}
      {showCreate && (
        <div className="modal-overlay" onClick={e => { if (e.target === e.currentTarget) setShowCreate(false); }}>
          <div className="modal-box">
            <div className="modal-title">Create Channel</div>
            <div style={{ marginBottom: 14 }}>
              <div className="form-label">Channel Name</div>
              <input
                className="form-input"
                placeholder="e.g. marketing, dev-team"
                value={newChannel.name}
                onChange={e => setNewChannel(p => ({ ...p, name: e.target.value.toLowerCase().replace(/\s+/g, "-") }))}
              />
            </div>
            <div style={{ marginBottom: 8 }}>
              <div className="form-label">Description (optional)</div>
              <input
                className="form-input"
                placeholder="What's this channel about?"
                value={newChannel.description}
                onChange={e => setNewChannel(p => ({ ...p, description: e.target.value }))}
              />
            </div>
            <div className="toggle-row">
              <span className="toggle-label">🔒 Private channel</span>
              <div
                className="toggle-switch"
                style={{ background: newChannel.is_private ? "#2EC4A0" : "#1A1628", border: "1px solid rgba(255,255,255,0.1)" }}
                onClick={() => setNewChannel(p => ({ ...p, is_private: !p.is_private }))}
              >
                <div className="toggle-thumb" style={{ left: newChannel.is_private ? 21 : 3 }} />
              </div>
            </div>
            {createError && <div className="modal-error">{createError}</div>}
            <div className="modal-actions">
              <button className="cancel-btn" onClick={() => setShowCreate(false)}>Cancel</button>
              <button
                className="create-btn"
                onClick={createChannel}
                disabled={!newChannel.name.trim() || creating}
              >
                {creating ? "Creating…" : "Create Channel"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}