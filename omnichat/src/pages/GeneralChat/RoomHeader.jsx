import { useState } from "react";
import { useSocket } from "../../context/SocketContext";
import api from "../../utils/api";

const S = `
  .rh-root {
    display: flex; align-items: center; gap: 12px;
    padding: 0 20px;
    height: 62px;
    border-bottom: 1px solid var(--border);
    background: var(--surface);
    flex-shrink: 0;
    z-index: 10;
  }
  .rh-avatar {
    width: 38px; height: 38px; border-radius: 50%;
    display: flex; align-items: center; justify-content: center;
    font-weight: 700; font-size: 0.85rem;
    color: #fff; flex-shrink: 0;
    cursor: pointer;
    font-family: 'Syne', sans-serif;
  }
  .rh-info { flex: 1; min-width: 0; cursor: pointer; }
  .rh-name {
    font-weight: 600; font-size: 0.92rem;
    white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
    color: var(--text);
  }
  .rh-sub {
    font-size: 0.72rem; color: var(--text3);
    display: flex; align-items: center; gap: 4px;
  }
  .rh-online-dot {
    width: 6px; height: 6px; border-radius: 50%;
    background: #22c55e;
    box-shadow: 0 0 6px #22c55e;
    display: inline-block;
  }
  .rh-actions { display: flex; align-items: center; gap: 4px; }
  .rh-btn {
    width: 34px; height: 34px;
    background: none; border: none;
    border-radius: 8px;
    display: flex; align-items: center; justify-content: center;
    cursor: pointer; color: var(--text3);
    font-size: 1.1rem;
    transition: all 0.15s;
  }
  .rh-btn:hover { background: var(--surface3); color: var(--text2); }
  .rh-btn.active { background: rgba(251,146,60,0.15); color: var(--amber); }

  /* Support ticket button */
  .rh-support-btn {
    display: inline-flex; align-items: center; gap: 5px;
    padding: 5px 12px; border-radius: 8px; cursor: pointer;
    font-size: 11px; font-weight: 600; font-family: inherit;
    background: rgba(240,168,48,0.12); color: #F0A830;
    border: 1px solid rgba(240,168,48,0.28); transition: all 0.15s;
    white-space: nowrap;
  }
  .rh-support-btn:hover { background: rgba(240,168,48,0.22); }

  /* Modal overlay */
  .stb-overlay {
    position: fixed; inset: 0; z-index: 500;
    background: rgba(0,0,0,0.65); backdrop-filter: blur(4px);
    display: flex; align-items: center; justify-content: center; padding: 20px;
  }
  .stb-modal {
    background: #13101E; border-radius: 16px;
    border: 1px solid rgba(255,255,255,0.08);
    padding: 26px; width: 420px; max-width: 100%;
  }
  .stb-title {
    font-family: 'Syne', sans-serif; font-size: 16px; font-weight: 700;
    color: #EDE8FF; margin-bottom: 5px;
  }
  .stb-sub { font-size: 13px; color: #6B618A; margin-bottom: 20px; line-height: 1.5; }
  .stb-label {
    font-size: 11px; color: #6B618A; text-transform: uppercase;
    letter-spacing: 0.08em; font-weight: 600; margin-bottom: 6px;
  }
  .stb-textarea {
    width: 100%; background: #1A1628;
    border: 1px solid rgba(255,255,255,0.08); border-radius: 10px;
    padding: 11px 14px; color: #EDE8FF; font-size: 13px;
    font-family: inherit; outline: none; box-sizing: border-box;
    transition: border-color 0.15s; resize: vertical; min-height: 90px;
    line-height: 1.6;
  }
  .stb-textarea:focus { border-color: rgba(240,168,48,0.4); }
  .stb-textarea::placeholder { color: #6B618A; }
  .stb-result { font-size: 13px; margin-top: 10px; }
  .stb-result.success { color: #2EC4A0; }
  .stb-result.error   { color: #FF6B6B; }
  .stb-footer {
    display: flex; gap: 10px; justify-content: flex-end;
    margin-top: 18px; align-items: center;
  }
  .stb-cancel {
    background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.08);
    color: #6B618A; border-radius: 9px; padding: 9px 18px;
    cursor: pointer; font-size: 13px; font-family: inherit; transition: color 0.15s;
  }
  .stb-cancel:hover { color: #EDE8FF; }
  .stb-submit {
    background: #F0A830; border: none; border-radius: 9px;
    color: #0D0B14; font-weight: 700; padding: 9px 22px;
    cursor: pointer; font-size: 13px; font-family: inherit; transition: all 0.15s;
  }
  .stb-submit:hover { background: #FFB940; }
  .stb-submit:disabled { opacity: 0.5; cursor: not-allowed; }
`;

const GRADIENTS = [
  "linear-gradient(135deg,#fb923c,#f97316)",
  "linear-gradient(135deg,#a78bfa,#7c3aed)",
  "linear-gradient(135deg,#34d399,#059669)",
  "linear-gradient(135deg,#60a5fa,#2563eb)",
  "linear-gradient(135deg,#f472b6,#db2777)",
];

function getGradient(name = "") {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = name.charCodeAt(i) + ((h << 5) - h);
  return GRADIENTS[Math.abs(h) % GRADIENTS.length];
}

function getInitials(name = "") {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

// ── Support Ticket Modal ──────────────────────────────────────────────────────
function SupportTicketModal({ businessUserId, businessName, onClose }) {
  const [subject, setSubject] = useState("");
  const [sending, setSending] = useState(false);
  const [result, setResult]   = useState(null); // { type, text }

  const submit = async () => {
    if (!subject.trim() || sending) return;
    setSending(true);
    setResult(null);
    try {
      // Resolve business_id from the owner's user_id
      const bizRes = await api.get(`/business/by-user/${businessUserId}`);
      const businessId = bizRes.data.business_id;

      await api.post("/business/ticket", {
        subject:     subject.trim(),
        business_id: businessId,
      });

      setResult({ type: "success", text: "Ticket submitted! They'll reply in their support inbox." });
      setSubject("");
      setTimeout(onClose, 2200);
    } catch (e) {
      setResult({
        type: "error",
        text: e?.response?.data?.detail || "Failed to submit. Please try again.",
      });
    }
    setSending(false);
  };

  return (
    <div
      className="stb-overlay"
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="stb-modal">
        <div className="stb-title">✉ Contact {businessName} Support</div>
        <div className="stb-sub">
          Describe your issue. The team will see it in their support inbox and reply to you.
        </div>

        <div className="stb-label">Describe your issue</div>
        <textarea
          className="stb-textarea"
          placeholder="e.g. I have a billing question, I can't access my account, I need a refund…"
          value={subject}
          onChange={e => setSubject(e.target.value)}
          autoFocus
        />

        {result && (
          <div className={`stb-result ${result.type}`}>
            {result.type === "success" ? "✓ " : "⚠ "}{result.text}
          </div>
        )}

        <div className="stb-footer">
          <button className="stb-cancel" onClick={onClose}>Cancel</button>
          <button
            className="stb-submit"
            onClick={submit}
            disabled={!subject.trim() || sending}
          >
            {sending ? "Submitting…" : "Submit Ticket"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Main RoomHeader ───────────────────────────────────────────────────────────
export default function RoomHeader({ room, onProfileClick, onSearch }) {
  const { onlineUsers }   = useSocket();
  const [searchActive, setSearchActive] = useState(false);
  const [showTicket, setShowTicket]     = useState(false);

  if (!room) return null;

  const isGroup   = !!(room.group_id || String(room.room_id || "").startsWith("group_"));
  const name      = room.name || room.group_name || room.other_user?.username || room.username || "Chat";
  const otherUser = room.other_user;
  const isOnline  = otherUser
    ? (otherUser.is_online || onlineUsers.has(otherUser.user_id))
    : false;

  // Show support button only when chatting 1-on-1 with a business account
  const isBusiness = !isGroup && (
    otherUser?.role === "business" ||
    otherUser?.account_type === "business"
  );

  const handleSearchClick = () => {
    setSearchActive(v => !v);
    onSearch?.();
  };

  return (
    <>
      <style>{S}</style>
      <div className="rh-root">

        {/* Avatar */}
        <div
          className="rh-avatar"
          style={{ background: getGradient(name) }}
          onClick={onProfileClick}
          title="View profile"
        >
          {getInitials(name)}
        </div>

        {/* Name + status */}
        <div className="rh-info" onClick={onProfileClick}>
          <div className="rh-name">{name}</div>
          <div className="rh-sub">
            {isGroup ? (
              <span>Group conversation</span>
            ) : isOnline ? (
              <><span className="rh-online-dot" /> Online</>
            ) : (
              <span>
                {otherUser?.last_seen
                  ? `Last seen ${new Date(otherUser.last_seen).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`
                  : "Offline"}
              </span>
            )}
          </div>
        </div>

        {/* Action buttons */}
        <div className="rh-actions">

          {/* Contact Support — only shown for business accounts */}
          {isBusiness && (
            <button
              className="rh-support-btn"
              onClick={() => setShowTicket(true)}
              title="Submit a support ticket"
            >
              ✉ Support
            </button>
          )}

          {/* Search */}
          <button
            className={`rh-btn ${searchActive ? "active" : ""}`}
            onClick={handleSearchClick}
            title="Search messages"
          >
            🔍
          </button>

          {/* Voice call */}
          <button className="rh-btn" title="Voice call (coming soon)">📞</button>

          {/* Video call */}
          <button className="rh-btn" title="Video call (coming soon)">🎥</button>

          {/* Info / profile */}
          <button className="rh-btn" onClick={onProfileClick} title="Profile info">ℹ️</button>
        </div>
      </div>

      {/* Support Ticket Modal */}
      {showTicket && isBusiness && (
        <SupportTicketModal
          businessUserId={otherUser.user_id}
          businessName={name}
          onClose={() => setShowTicket(false)}
        />
      )}
    </>
  );
}