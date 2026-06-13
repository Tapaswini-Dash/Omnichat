import { useState, useRef } from "react";
import api from "../../utils/api";
import EmojiPicker from "emoji-picker-react";

const S = `
  .mb-wrap {
    display: flex; flex-direction: column; gap: 2px;
    max-width: 58%;
    animation: bubbleIn 0.18s cubic-bezier(0.34,1.56,0.64,1);
  }
  @keyframes bubbleIn {
    from { opacity:0; transform:translateY(8px) scale(0.97); }
    to   { opacity:1; transform:translateY(0)   scale(1);    }
  }
  .mb-row { display:flex; align-items:flex-end; gap:8px; }
  .mb-row.me   { flex-direction:row-reverse; }
  .mb-row.them { flex-direction:row; }
  .mb-av {
    width:26px; height:26px; border-radius:50%;
    display:flex; align-items:center; justify-content:center;
    font-size:0.65rem; font-weight:700; color:#fff;
    flex-shrink:0; font-family:'Syne',sans-serif;
  }
  .mb-bubble {
    padding:8px 12px; border-radius:16px;
    font-size:0.88rem; line-height:1.5;
    word-break:break-word; position:relative;
    max-width:100%; user-select:text;
  }
  .mb-bubble.them {
    background:#1e1b26; color:rgba(245,240,255,0.9);
    border:1px solid rgba(255,255,255,0.07);
    border-bottom-left-radius:4px;
  }
  .mb-bubble.me {
    background:linear-gradient(135deg,#fb923c,#f97316);
    color:#fff; border-bottom-right-radius:4px;
    box-shadow:0 2px 12px rgba(251,146,60,0.3);
  }
  .mb-bubble.deleted {
    background:rgba(255,255,255,0.04) !important;
    border:1px solid rgba(255,255,255,0.06) !important;
    color:rgba(245,240,255,0.3) !important;
    font-style:italic; box-shadow:none !important;
  }
  .mb-sender {
    font-size:0.7rem; font-weight:600; color:#fb923c;
    margin-left:34px; margin-bottom:2px;
  }
  .mb-meta {
    display:flex; align-items:center; gap:4px;
    font-size:0.68rem; color:rgba(245,240,255,0.3);
    margin-top:2px; user-select:none;
  }
  .mb-row.me   .mb-meta { justify-content:flex-end; }
  .mb-row.them .mb-meta { justify-content:flex-start; margin-left:34px; }
  .mb-ticks      { font-size:0.72rem; color:rgba(245,240,255,0.4); }
  .mb-ticks.read { color:#fb923c; }
  .mb-reply {
    background:rgba(255,255,255,0.06); border-left:3px solid #fb923c;
    border-radius:6px; padding:4px 8px; margin-bottom:4px;
    font-size:0.75rem; color:rgba(245,240,255,0.5);
    overflow:hidden; text-overflow:ellipsis; white-space:nowrap;
  }
  .mb-reactions { display:flex; flex-wrap:wrap; gap:4px; margin-top:4px; }
  .mb-rpill {
    background:rgba(255,255,255,0.07); border:1px solid rgba(255,255,255,0.1);
    border-radius:999px; padding:2px 7px; font-size:0.78rem;
    cursor:pointer; transition:all 0.15s;
    display:flex; align-items:center; gap:3px;
    color:rgba(245,240,255,0.7); user-select:none;
  }
  .mb-rpill:hover { background:rgba(251,146,60,0.15); border-color:rgba(251,146,60,0.3); }
  .mb-rpill.mine  { background:rgba(251,146,60,0.15); border-color:rgba(251,146,60,0.4); }

  /* Quick emoji bar */
  .mb-qe-bar {
    position:absolute; top:-42px;
    display:flex; gap:2px;
    background:#1e1b26; border:1px solid rgba(255,255,255,0.1);
    border-radius:999px; padding:5px 8px;
    box-shadow:0 4px 16px rgba(0,0,0,0.5);
    z-index:50; white-space:nowrap; pointer-events:all;
  }
  .mb-qe-bar.me   { right:0; }
  .mb-qe-bar.them { left:0; }
  .mb-qe-btn {
    background:none; border:none; cursor:pointer;
    font-size:1.15rem; padding:2px 3px; transition:transform 0.1s;
    line-height:1; border-radius:50%;
    display:flex; align-items:center; justify-content:center; pointer-events:all;
  }
  .mb-qe-btn:hover { transform:scale(1.35); background:rgba(255,255,255,0.08); }

  /* Context backdrop */
  .mb-ctx-backdrop { position:fixed; inset:0; z-index:998; }

  /* Context menu */
  .mb-ctx {
    position:fixed; z-index:999;
    background:#1e1b26; border:1px solid rgba(255,255,255,0.1);
    border-radius:12px; padding:6px; min-width:210px;
    box-shadow:0 8px 32px rgba(0,0,0,0.6);
    animation:ctxIn 0.15s ease;
  }
  @keyframes ctxIn {
    from { opacity:0; transform:scale(0.95) translateY(-4px); }
    to   { opacity:1; transform:scale(1)    translateY(0); }
  }

  /* Normal item */
  .mb-ctx-item {
    display:flex; align-items:center; gap:10px;
    padding:9px 14px; border-radius:8px; font-size:0.83rem;
    cursor:pointer; color:rgba(245,240,255,0.8); transition:background 0.12s;
    background:none; border:none; width:100%; text-align:left; font-family:inherit;
  }
  .mb-ctx-item:hover { background:rgba(255,255,255,0.07); }

  /* Delete trigger — looks like a normal item but red */
  .mb-ctx-item.del-trigger { color:#f87171; }
  .mb-ctx-item.del-trigger:hover { background:rgba(239,68,68,0.1); }

  /* Divider */
  .mb-ctx-divider { height:1px; background:rgba(255,255,255,0.07); margin:4px 6px; }

  /* Delete sub-options panel — slides in */
  .mb-del-panel {
    border-radius:8px; overflow:hidden;
    border:1px solid rgba(239,68,68,0.2);
    background:rgba(239,68,68,0.04);
    animation:ctxIn 0.13s ease;
  }
  .mb-del-panel-title {
    padding:6px 14px 4px;
    font-size:0.68rem; font-weight:700; letter-spacing:0.08em;
    text-transform:uppercase; color:rgba(248,113,113,0.5);
    user-select:none;
  }
  .mb-del-opt {
    display:flex; align-items:center; gap:10px;
    padding:9px 14px; font-size:0.83rem;
    cursor:pointer; transition:background 0.12s;
    background:none; border:none; width:100%; text-align:left; font-family:inherit;
  }
  .mb-del-opt.for-me       { color:#f87171; }
  .mb-del-opt.for-me:hover { background:rgba(239,68,68,0.1); }
  .mb-del-opt.for-all       { color:#ef4444; font-weight:600; }
  .mb-del-opt.for-all:hover { background:rgba(239,68,68,0.15); }
  .mb-del-opt.cancel-opt       { color:rgba(245,240,255,0.4); font-size:0.8rem; }
  .mb-del-opt.cancel-opt:hover { background:rgba(255,255,255,0.05); color:rgba(245,240,255,0.7); }
  .mb-del-opt:disabled { opacity:0.5; cursor:not-allowed; }
`;


const QUICK_EMOJIS = ["❤️", "😂", "👍", "🔥", "😮", "😢", "+"];
const GRADIENTS = [
  "linear-gradient(135deg,#fb923c,#f97316)",
  "linear-gradient(135deg,#a78bfa,#7c3aed)",
  "linear-gradient(135deg,#34d399,#059669)",
  "linear-gradient(135deg,#60a5fa,#2563eb)",
  "linear-gradient(135deg,#f472b6,#db2777)",
];
function getGrad(name = "") {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = name.charCodeAt(i) + ((h << 5) - h);
  return GRADIENTS[Math.abs(h) % GRADIENTS.length];
}
function getInitials(name = "") {
  const p = name.trim().split(/\s+/);
  return p.length === 1 ? p[0].slice(0, 2).toUpperCase() : (p[0][0] + p[p.length - 1][0]).toUpperCase();
}
function fmtTime(ts) {
  if (!ts) return "";
  const s = ts.endsWith("Z") || ts.includes("+") ? ts : ts + "Z";
  return new Date(s).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export default function MessageBubble({
  message, isMe, currentUser, showSender,
  onReply, onReact, onDelete,
}
) {
  const [showCtx,    setShowCtx]    = useState(false);
  const [ctxPos,     setCtxPos]     = useState({ x: 0, y: 0 });
  const [showDelSub, setShowDelSub] = useState(false); // show delete sub-options
  const [showQE,     setShowQE]     = useState(false);
  const [deleting,   setDeleting]   = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
const [emojiPickerPos, setEmojiPickerPos] = useState({ x: 0, y: 0 });
  const qeTimer = useRef(null);

  if (!message) return null;

  const isDeleted  = message.is_deleted;
  const ts         = message.timestamp || message.created_at;
  const senderName = message.sender_name || message.sender?.username || "";

  const handleMouseEnter = () => { clearTimeout(qeTimer.current); if (!isDeleted) setShowQE(true); };
  const handleMouseLeave = () => { qeTimer.current = setTimeout(() => setShowQE(false), 200); };

  const openCtx = (e) => {
    e.preventDefault();
    const x = Math.min(e.clientX, window.innerWidth  - 230);
    const y = Math.max(10,Math.min(e.clientY, window.innerHeight - 320));
    setCtxPos({ x, y });
    setShowDelSub(false);
    setShowCtx(true);
  };

  const closeCtx = () => { setShowCtx(false); setShowDelSub(false); };

const handleDeleteForMe = async () => {
  closeCtx();
  try {
    await api.delete(`/messages/${message.msg_id}/me`);
  } catch {}
  onDelete?.(message.msg_id, "me");
};
  const handleDeleteForEveryone = async () => {
    if (deleting) return;
    setDeleting(true);
    closeCtx();
    try {
      await api.delete(`/messages/${message.msg_id}`);
      onDelete?.(message.msg_id, "everyone");
    } catch {
      onDelete?.(message.msg_id, "everyone");
    }
    setDeleting(false);
  };

  const reactions = message.reactions || [];
  const reactionMap = {};
  reactions.forEach(r => {
    if (!reactionMap[r.emoji]) reactionMap[r.emoji] = { count: 0, mine: false };
    reactionMap[r.emoji].count++;
    if (r.user_id === currentUser?.user_id) reactionMap[r.emoji].mine = true;
  });

  return (
    <>
      <style>{S}</style>

      {showCtx && (
        <div className="mb-ctx-backdrop" onClick={closeCtx} onContextMenu={e => { e.preventDefault(); closeCtx(); }} />
      )}

      <div className="mb-wrap" style={{ alignSelf: isMe ? "flex-end" : "flex-start" }}>

        {showSender && senderName && !isMe && (
          <div className="mb-sender">{senderName}</div>
        )}

        <div className={`mb-row ${isMe ? "me" : "them"}`}>
          {!isMe && (
            <div className="mb-av" style={{ background: getGrad(senderName || "?") }}>
              {getInitials(senderName || "?")}
            </div>
          )}

          <div style={{ position:"relative" }} onMouseEnter={handleMouseEnter} onMouseLeave={handleMouseLeave}>
            {showQE && !isDeleted && (
              <div
                className={`mb-qe-bar ${isMe ? "me" : "them"}`}
                onMouseEnter={handleMouseEnter}
                onMouseLeave={handleMouseLeave}
              >
                {QUICK_EMOJIS.map(e => (
                  <button
                    key={e} className="mb-qe-btn"
                    onMouseDown={ev => {
                      ev.preventDefault(); ev.stopPropagation();
                      if (e === "+") {
                        const x = Math.min(ev.clientX, window.innerWidth - 360);
                        const y = Math.max(10, Math.min(ev.clientY, window.innerHeight - 450));
                        setEmojiPickerPos({ x, y });
                        setShowEmojiPicker(true);
                      } else {
                        onReact?.(message.msg_id, e);
                      }
                      setShowQE(false);
                    }}
                    title={e === "+" ? "More options" : e}
                  >{e}</button>
                ))}
              </div>
            )}

            {message.reply_to_id && !isDeleted && (
              <div className="mb-reply">↩ Replying to a message</div>
            )}

            <div
              className={`mb-bubble ${isMe ? "me" : "them"} ${isDeleted ? "deleted" : ""}`}
              onContextMenu={openCtx}
              style={{ opacity: deleting ? 0.5 : 1, transition:"opacity 0.2s" }}
            >
              {isDeleted
                ? "🚫 This message was deleted"
                : message.msg_type === "image" && message.file_url
                ? <img src={`http://localhost:8000${message.file_url}`} alt="attachment" style={{ maxWidth:240, maxHeight:200, borderRadius:8, display:"block" }} />
               : message.msg_type === "audio" && message.file_url
? <FixedAudio src={`http://localhost:8000${message.file_url}`} isMe={isMe} />
                : message.msg_type === "file" && message.file_url
                ? <a href={`http://localhost:8000${message.file_url}`} target="_blank" rel="noreferrer" style={{ color:isMe?"#fff":"#fb923c", textDecoration:"underline", fontSize:"0.85rem" }}>📎 {message.file_url.split("/").pop()}</a>
                : message.content
              }
            </div>
          </div>
        </div>

        {Object.keys(reactionMap).length > 0 && (
          <div className="mb-reactions" style={{ justifyContent:isMe?"flex-end":"flex-start", paddingLeft:isMe?0:34 }}>
            {Object.entries(reactionMap).map(([emoji, { count, mine }]) => (
              <button key={emoji} className={`mb-rpill ${mine?"mine":""}`} onClick={() => onReact?.(message.msg_id, emoji)}>
                {emoji}{count > 1 && <span>{count}</span>}
              </button>
            ))}
          </div>
        )}

        <div className={`mb-row ${isMe ? "me" : "them"}`}>
          <div className="mb-meta">
            <span>{fmtTime(ts)}</span>
            {isMe && !isDeleted && (
              <span className={`mb-ticks ${message.is_read ? "read" : ""}`}>{message.is_read ? "✓✓" : "✓"}</span>
            )}
            {message.is_edited && !isDeleted && (
              <span style={{ fontSize:"0.65rem", opacity:0.5 }}>edited</span>
            )}
          </div>
        </div>
      </div>

      {/* ── Context menu ── */}
      {showCtx && (
        <div className="mb-ctx" style={{ top: ctxPos.y, left: ctxPos.x }}>

          {!isDeleted && (
            <>
              <button className="mb-ctx-item" onClick={() => { onReply?.(message); closeCtx(); }}>
                ↩ &nbsp; Reply
              </button>
              <button className="mb-ctx-item" onClick={() => { navigator.clipboard.writeText(message.content || ""); closeCtx(); }}>
                📋 &nbsp; Copy text
              </button>
              <div className="mb-ctx-divider" />
            </>
          )}

          {/* ── Single "Delete" item — click expands to sub-options ── */}
          {!isDeleted && !showDelSub && (
            <button
              className="mb-ctx-item del-trigger"
              onClick={() => setShowDelSub(true)}
            >
              🗑️ &nbsp; Delete
            </button>
          )}

          {/* ── Delete sub-options (replaces the Delete button) ── */}
          {!isDeleted && showDelSub && (
            <div className="mb-del-panel">
              <div className="mb-del-panel-title">Delete message</div>

              {/* Delete for me — always */}
              <button className="mb-del-opt for-me" onClick={handleDeleteForMe}>
                🙋 &nbsp; Delete for me
              </button>

              {/* Delete for everyone — only my messages */}
              {isMe && (
                <button
                  className="mb-del-opt for-all"
                  onClick={handleDeleteForEveryone}
                  disabled={deleting}
                >
                  🌐 &nbsp; {deleting ? "Deleting…" : "Delete for everyone"}
                </button>
              )}

              {/* Cancel — go back */}
              <button className="mb-del-opt cancel-opt" onClick={() => setShowDelSub(false)}>
                ✕ &nbsp; Cancel
              </button>
            </div>
          )}

        </div>
      )}
      {showEmojiPicker && (
        <>
          <div className="mb-ctx-backdrop" onClick={() => setShowEmojiPicker(false)} />
          <div style={{ position: "fixed", top: emojiPickerPos.y, left: emojiPickerPos.x, zIndex: 999 }}>
            <EmojiPicker
              theme="dark"
              onEmojiClick={(emojiData) => {
                onReact?.(message.msg_id, emojiData.emoji);
                setShowEmojiPicker(false);
              }}
              width={350}
              height={400}
              searchDisabled={false}
              skinTonesDisabled
              previewConfig={{ showPreview: false }}
            />
          </div>
        </>
      )}
    </>
  );
}
function FixedAudio({ src }) {
  const audioRef = useRef(null);

  const handleLoadedMetadata = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.duration === Infinity || isNaN(audio.duration)) {
      audio.currentTime = 1e101;
      audio.ontimeupdate = () => {
        audio.ontimeupdate = null;
        audio.currentTime = 0;
      };
    }
  };

  return (
    <audio
      ref={audioRef}
      controls
      src={src}
      onLoadedMetadata={handleLoadedMetadata}
      style={{ width: 220, height: 36, borderRadius: 20, outline: "none" }}
    />
  );
}