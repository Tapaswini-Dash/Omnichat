import { useState, useEffect, useRef } from "react";
import api from "../../utils/api";

// NOTE TO BACKEND: InboxPage needs two endpoints that don't exist yet:
//   GET  /business/me/inbox/{ticket_id}/messages
//   POST /business/me/inbox/{ticket_id}/reply
// Until those are added, the conversation panel shows a "not available yet" state
// instead of silently showing mock data.

function formatTime(iso) {
  if (!iso) return "";
  try { return new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }); }
  catch { return ""; }
}
function formatDate(iso) {
  if (!iso) return "";
  try {
    const d = new Date(iso);
    const today = new Date();
    if (d.toDateString() === today.toDateString()) return formatTime(iso);
    return d.toLocaleDateString([], { month: "short", day: "numeric" });
  } catch { return ""; }
}

const STATUS_COLORS = {
  open:        { bg: "rgba(240,168,48,0.12)",  color: "#F0A830", border: "rgba(240,168,48,0.3)" },
  in_progress: { bg: "rgba(46,196,160,0.12)",  color: "#2EC4A0", border: "rgba(46,196,160,0.3)" },
  resolved:    { bg: "rgba(107,97,138,0.15)",  color: "#6B618A", border: "rgba(107,97,138,0.3)" },
};

const TABS    = ["All", "Open", "In Progress", "Resolved"];
const TAB_MAP = { All: null, Open: "open", "In Progress": "in_progress", Resolved: "resolved" };

function StatusBadge({ status }) {
  const s = STATUS_COLORS[status] || STATUS_COLORS.open;
  return (
    <span style={{ display: "inline-flex", alignItems: "center", padding: "2px 9px", borderRadius: 100, fontSize: 11, fontWeight: 600, background: s.bg, color: s.color, border: `1px solid ${s.border}` }}>
      {status?.replace("_", " ")}
    </span>
  );
}

export default function InboxPage() {
  const [tickets, setTickets]           = useState([]);
  const [activeTicket, setActiveTicket] = useState(null);
  const [messages, setMessages]         = useState([]);
  const [loading, setLoading]           = useState(true);
  const [loadError, setLoadError]       = useState("");
  const [msgLoading, setMsgLoading]     = useState(false);
  const [msgError, setMsgError]         = useState("");
  const [activeTab, setActiveTab]       = useState("All");
  const [reply, setReply]               = useState("");
  const [sending, setSending]           = useState(false);
  const [sendError, setSendError]       = useState("");
  const [statusUpdating, setStatusUpdating] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => { fetchTickets(); }, []);

  useEffect(() => {
    if (activeTicket) fetchMessages(activeTicket.ticket_id);
  }, [activeTicket]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const fetchTickets = async () => {
    setLoading(true);
    setLoadError("");
    try {
      const res = await api.get("/business/me/inbox");
      setTickets(res.data || []);
      if (res.data?.length) setActiveTicket(res.data[0]);
    } catch (e) {
      setLoadError(e?.response?.data?.detail || "Failed to load tickets.");
    }
    setLoading(false);
  };

  const fetchMessages = async (ticketId) => {
    setMsgLoading(true);
    setMsgError("");
    try {
      const res = await api.get(`/business/me/inbox/${ticketId}/messages`);
      setMessages(res.data || []);
    } catch (e) {
      const status = e?.response?.status;
      if (status === 404 || status === 405) {
        // Endpoint not implemented yet — show a clear state instead of mock data
        setMsgError("__not_implemented__");
      } else {
        setMsgError(e?.response?.data?.detail || "Failed to load conversation.");
      }
      setMessages([]);
    }
    setMsgLoading(false);
  };

  const updateTicket = async (ticketId, patch) => {
    setStatusUpdating(true);
    try {
      await api.patch(`/business/me/inbox/${ticketId}`, patch);
      setTickets(prev => prev.map(t => t.ticket_id === ticketId ? { ...t, ...patch } : t));
      if (activeTicket?.ticket_id === ticketId) setActiveTicket(t => ({ ...t, ...patch }));
    } catch (e) {
      // Status update failed — revert visually by re-fetching
      await fetchTickets();
    }
    setStatusUpdating(false);
  };

  const sendReply = async () => {
    if (!reply.trim() || !activeTicket || sending) return;
    setSending(true);
    setSendError("");
    const content = reply.trim();
    setReply("");

    const optimistic = {
      msg_id:      `opt-${Date.now()}`,
      sender_name: "Support",
      content,
      created_at:  new Date().toISOString(),
      is_support:  true,
      optimistic:  true,
    };
    setMessages(prev => [...prev, optimistic]);

    try {
      const res = await api.post(`/business/me/inbox/${activeTicket.ticket_id}/reply`, { content });
      setMessages(prev => prev.map(m =>
        m.msg_id === optimistic.msg_id ? { ...res.data, is_support: true } : m
      ));
    } catch (e) {
      setMessages(prev => prev.filter(m => m.msg_id !== optimistic.msg_id));
      setSendError(e?.response?.data?.detail || "Failed to send reply. Try again.");
      setReply(content);
    }
    setSending(false);
  };

  const filteredTickets = tickets.filter(t => {
    const status = TAB_MAP[activeTab];
    return !status || t.status === status;
  });

  return (
    <div style={{ display: "flex", height: "calc(100vh - 104px)", fontFamily: "'DM Sans', sans-serif", borderRadius: 14, overflow: "hidden", border: "1px solid rgba(255,255,255,0.05)" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Syne:wght@700;800&family=DM+Sans:wght@300;400;500;600&display=swap');
        .inbox-list { width:300px;min-width:300px;background:#13101E;border-right:1px solid rgba(255,255,255,0.05);display:flex;flex-direction:column;overflow:hidden; }
        .inbox-header { padding:16px 16px 0;border-bottom:1px solid rgba(255,255,255,0.05); }
        .inbox-title { font-family:'Syne',sans-serif;font-size:15px;font-weight:700;color:#EDE8FF;margin-bottom:12px; }
        .tab-row { display:flex;gap:2px;overflow-x:auto;padding-bottom:1px; }
        .tab-row::-webkit-scrollbar { display:none; }
        .tab-btn { padding:6px 12px;border-radius:8px;border:none;cursor:pointer;font-family:'DM Sans',sans-serif;font-size:12px;font-weight:500;transition:all 0.15s;white-space:nowrap;flex-shrink:0; }
        .tab-active   { background:rgba(240,168,48,0.15);color:#F0A830; }
        .tab-inactive { background:transparent;color:#6B618A; }
        .tab-inactive:hover { background:rgba(255,255,255,0.04);color:#EDE8FF; }
        .ticket-list { overflow-y:auto;flex:1; }
        .ticket-list::-webkit-scrollbar { width:3px; }
        .ticket-list::-webkit-scrollbar-thumb { background:rgba(255,255,255,0.06);border-radius:4px; }
        .ticket-item { padding:14px 16px;cursor:pointer;border-bottom:1px solid rgba(255,255,255,0.03);transition:background 0.12s; }
        .ticket-item:hover { background:rgba(255,255,255,0.03); }
        .ticket-item.active { background:rgba(240,168,48,0.07);border-left:2px solid #F0A830; }
        .ticket-top { display:flex;align-items:flex-start;justify-content:space-between;gap:8px;margin-bottom:6px; }
        .ticket-customer { font-size:13px;font-weight:600;color:#EDE8FF; }
        .ticket-time { font-size:10px;color:#6B618A;flex-shrink:0; }
        .ticket-subject { font-size:12px;color:#6B618A;margin-bottom:6px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap; }
        .convo-area { flex:1;display:flex;flex-direction:column;background:#0D0B14;overflow:hidden; }
        .convo-header { padding:14px 20px;border-bottom:1px solid rgba(255,255,255,0.05);background:#13101E;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px; }
        .convo-subject { font-family:'Syne',sans-serif;font-size:14px;font-weight:700;color:#EDE8FF; }
        .ctrl-select { background:#1A1628;border:1px solid rgba(255,255,255,0.08);color:#EDE8FF;border-radius:8px;padding:5px 10px;font-size:12px;font-family:'DM Sans',sans-serif;cursor:pointer; }
        .ctrl-select:disabled { opacity:0.5;cursor:not-allowed; }
        .messages-area { flex:1;overflow-y:auto;padding:20px;display:flex;flex-direction:column;gap:12px; }
        .messages-area::-webkit-scrollbar { width:4px; }
        .messages-area::-webkit-scrollbar-thumb { background:rgba(255,255,255,0.05);border-radius:4px; }
        .msg-bubble { max-width:70%;padding:10px 14px;border-radius:12px;font-size:13px;line-height:1.5; }
        .msg-support  { align-self:flex-end;background:rgba(240,168,48,0.12);color:#F0D090;border-bottom-right-radius:3px; }
        .msg-customer { align-self:flex-start;background:#1A1628;color:#EDE8FF;border-bottom-left-radius:3px; }
        .msg-optimistic { opacity:0.65; }
        .msg-sender { font-size:10px;margin-bottom:3px;opacity:0.6;font-weight:600; }
        .msg-time { font-size:10px;margin-top:4px;opacity:0.5;text-align:right; }
        .reply-area { padding:14px 20px;border-top:1px solid rgba(255,255,255,0.05);background:#13101E;display:flex;flex-direction:column;gap:6px; }
        .reply-inner { display:flex;gap:10px;align-items:flex-end; }
        .reply-input { flex:1;background:#1A1628;border:1px solid rgba(255,255,255,0.08);border-radius:10px;padding:10px 14px;color:#EDE8FF;font-size:13px;font-family:'DM Sans',sans-serif;resize:none;min-height:40px;max-height:120px;outline:none;transition:border-color 0.15s;line-height:1.5; }
        .reply-input:focus { border-color:rgba(240,168,48,0.4); }
        .reply-input::placeholder { color:#6B618A; }
        .send-btn { background:#F0A830;border:none;border-radius:10px;color:#0D0B14;font-weight:700;padding:10px 18px;cursor:pointer;font-family:'DM Sans',sans-serif;font-size:13px;transition:all 0.15s;flex-shrink:0; }
        .send-btn:hover { background:#FFB940; }
        .send-btn:disabled { opacity:0.5;cursor:not-allowed; }
        .send-error { font-size:12px;color:#FF6B6B; }
        .empty-state { flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#6B618A;font-size:14px;text-align:center;padding:20px; }
        .load-error { padding:20px;text-align:center;color:#FF6B6B;font-size:13px; }
        .retry-btn { background:none;border:1px solid rgba(255,107,107,0.3);color:#FF6B6B;border-radius:8px;padding:6px 14px;cursor:pointer;font-size:12px;margin-top:10px;font-family:'DM Sans',sans-serif; }
        .not-impl-notice { flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;color:#6B618A;font-size:13px;text-align:center;padding:32px; }
        .not-impl-code { background:#13101E;border:1px solid rgba(255,255,255,0.07);border-radius:8px;padding:10px 14px;font-size:11px;color:#9B72F0;font-family:monospace;margin-top:6px;text-align:left;white-space:pre; }
        .skeleton { background:linear-gradient(90deg,#1A1628 25%,#211C34 50%,#1A1628 75%);background-size:200% 100%;animation:shimmer 1.5s infinite;border-radius:8px; }
        @keyframes shimmer { 0%{background-position:200% 0}100%{background-position:-200% 0} }
      `}</style>

      {/* Ticket List */}
      <div className="inbox-list">
        <div className="inbox-header">
          <div className="inbox-title">Support Inbox</div>
          <div className="tab-row">
            {TABS.map(tab => (
              <button
                key={tab}
                className={`tab-btn ${activeTab === tab ? "tab-active" : "tab-inactive"}`}
                onClick={() => setActiveTab(tab)}
              >
                {tab}
              </button>
            ))}
          </div>
          <div style={{ height: 12 }} />
        </div>

        <div className="ticket-list">
          {loading ? (
            [1,2,3].map(i => (
              <div key={i} style={{ padding: 14, borderBottom: "1px solid rgba(255,255,255,0.03)" }}>
                <div style={{ background: "#1A1628", height: 14, borderRadius: 6, width: "60%", marginBottom: 8 }} />
                <div style={{ background: "#1A1628", height: 11, borderRadius: 6, width: "80%" }} />
              </div>
            ))
          ) : loadError ? (
            <div className="load-error">
              {loadError}
              <br />
              <button className="retry-btn" onClick={fetchTickets}>Retry</button>
            </div>
          ) : filteredTickets.length === 0 ? (
            <div style={{ padding: 24, textAlign: "center", color: "#6B618A", fontSize: 13 }}>
              No {activeTab !== "All" ? activeTab.toLowerCase() : ""} tickets
            </div>
          ) : filteredTickets.map(t => (
            <div
              key={t.ticket_id}
              className={`ticket-item${activeTicket?.ticket_id === t.ticket_id ? " active" : ""}`}
              onClick={() => setActiveTicket(t)}
            >
              <div className="ticket-top">
                <span className="ticket-customer">{t.customer_name || "Customer"}</span>
                <span className="ticket-time">{formatDate(t.created_at)}</span>
              </div>
              <div className="ticket-subject">{t.subject || "No subject"}</div>
              <StatusBadge status={t.status} />
            </div>
          ))}
        </div>
      </div>

      {/* Conversation */}
      {activeTicket ? (
        <div className="convo-area">
          <div className="convo-header">
            <div>
              <div className="convo-subject">{activeTicket.subject || "No subject"}</div>
              <div style={{ fontSize: 12, color: "#6B618A", marginTop: 2, display: "flex", alignItems: "center", gap: 8 }}>
                {activeTicket.customer_name} · <StatusBadge status={activeTicket.status} />
              </div>
            </div>
            <select
              className="ctrl-select"
              value={activeTicket.status}
              disabled={statusUpdating}
              onChange={e => updateTicket(activeTicket.ticket_id, { status: e.target.value })}
            >
              <option value="open">Open</option>
              <option value="in_progress">In Progress</option>
              <option value="resolved">Resolved</option>
            </select>
          </div>

          {/* Messages area */}
          {msgLoading ? (
            <div className="messages-area" style={{ justifyContent: "center", alignItems: "center" }}>
              <span style={{ color: "#6B618A", fontSize: 13 }}>Loading conversation…</span>
            </div>
          ) : msgError === "__not_implemented__" ? (
            <div className="not-impl-notice">
              <div style={{ fontSize: 28 }}>🔧</div>
              <div style={{ fontWeight: 600, color: "#EDE8FF" }}>Conversation thread coming soon</div>
              <div>Add these endpoints to your backend to enable ticket messaging:</div>
              <div className="not-impl-code">{`GET  /business/me/inbox/{ticket_id}/messages\nPOST /business/me/inbox/{ticket_id}/reply`}</div>
            </div>
          ) : msgError ? (
            <div className="messages-area" style={{ justifyContent: "center", alignItems: "center" }}>
              <span style={{ color: "#FF6B6B", fontSize: 13 }}>{msgError}</span>
              <button className="retry-btn" onClick={() => fetchMessages(activeTicket.ticket_id)}>
                Retry
              </button>
            </div>
          ) : (
            <>
              <div className="messages-area">
                {messages.length === 0 ? (
                  <div style={{ alignSelf: "center", color: "#6B618A", fontSize: 13, padding: "40px 0" }}>
                    No messages in this ticket yet.
                  </div>
                ) : messages.map(m => (
                  <div key={m.msg_id} className={`msg-bubble ${m.is_support ? "msg-support" : "msg-customer"}${m.optimistic ? " msg-optimistic" : ""}`}>
                    <div className="msg-sender">{m.sender_name}</div>
                    {m.content}
                    <div className="msg-time">
                      {formatTime(m.created_at)}
                      {m.optimistic && " · sending…"}
                    </div>
                  </div>
                ))}
                <div ref={bottomRef} />
              </div>

              <div className="reply-area">
                {sendError && <div className="send-error">{sendError}</div>}
                <div className="reply-inner">
                  <textarea
                    className="reply-input"
                    placeholder="Type a reply…"
                    value={reply}
                    onChange={e => { setReply(e.target.value); setSendError(""); }}
                    onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendReply(); } }}
                    rows={1}
                  />
                  <button className="send-btn" onClick={sendReply} disabled={!reply.trim() || sending}>
                    {sending ? "…" : "Send"}
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      ) : (
        <div className="convo-area">
          <div className="empty-state">
            <div style={{ fontSize: 36, marginBottom: 12 }}>✉</div>
            <div>Select a ticket to view the conversation</div>
          </div>
        </div>
      )}
    </div>
  );
}