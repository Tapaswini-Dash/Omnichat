import { useState, useEffect } from "react";
import { useSocket } from "../../context/SocketContext";

const S = `
  .up-root {
    display: flex; flex-direction: column;
    height: 100%; background: var(--surface);
    overflow: hidden;
  }

  .up-header {
    display: flex; align-items: center; justify-content: space-between;
    padding: 16px 18px 14px;
    border-bottom: 1px solid var(--border);
    flex-shrink: 0;
  }
  .up-header-title {
    font-family: 'Syne', sans-serif;
    font-size: 0.9rem; font-weight: 700; color: var(--text);
  }
  .up-close {
    background: var(--surface2); border: 1px solid var(--border);
    border-radius: 8px; color: var(--text2);
    width: 30px; height: 30px;
    display: flex; align-items: center; justify-content: center;
    cursor: pointer; font-size: 0.85rem; transition: all 0.15s;
  }
  .up-close:hover { background: var(--surface3); color: var(--text); }

  .up-body {
    flex: 1; overflow-y: auto;
    scrollbar-width: thin;
    scrollbar-color: var(--surface3) transparent;
  }

  /* Hero section */
  .up-hero {
    display: flex; flex-direction: column; align-items: center;
    padding: 28px 20px 20px;
    border-bottom: 1px solid var(--border);
    gap: 10px;
  }
  .up-avatar-wrap { position: relative; }
  .up-avatar {
    width: 76px; height: 76px; border-radius: 50%;
    display: flex; align-items: center; justify-content: center;
    font-family: 'Syne', sans-serif; font-weight: 700;
    font-size: 1.5rem; color: #fff;
    box-shadow: 0 0 0 3px var(--surface), 0 0 0 5px var(--border);
  }
  .up-avatar[data-seed="0"] { background: linear-gradient(135deg,#f59e0b,#ef4444); }
  .up-avatar[data-seed="1"] { background: linear-gradient(135deg,#6366f1,#8b5cf6); }
  .up-avatar[data-seed="2"] { background: linear-gradient(135deg,#10b981,#3b82f6); }
  .up-avatar[data-seed="3"] { background: linear-gradient(135deg,#ec4899,#f97316); }
  .up-avatar[data-seed="4"] { background: linear-gradient(135deg,#14b8a6,#6366f1); }
  .up-avatar img { width: 100%; height: 100%; border-radius: 50%; object-fit: cover; }

  .up-online-badge {
    position: absolute; bottom: 3px; right: 3px;
    width: 14px; height: 14px; border-radius: 50%;
    background: var(--green);
    border: 2px solid var(--surface);
  }

  .up-name {
    font-family: 'Syne', sans-serif;
    font-size: 1.1rem; font-weight: 700; color: var(--text);
    text-align: center;
  }
  .up-username { font-size: 0.8rem; color: var(--text3); }

  .up-bio {
    font-size: 0.82rem; color: var(--text2);
    text-align: center; line-height: 1.5;
    padding: 0 8px;
  }

  .up-verified {
    display: inline-flex; align-items: center; gap: 4px;
    background: rgba(34,197,94,0.1); border: 1px solid rgba(34,197,94,0.25);
    border-radius: 20px; padding: 2px 10px;
    font-size: 0.72rem; font-weight: 600; color: var(--green);
  }

  /* Action buttons */
  .up-actions {
    display: flex; gap: 8px; margin-top: 4px;
  }
  .up-action-btn {
    flex: 1; display: flex; flex-direction: column; align-items: center; gap: 4px;
    padding: 9px 6px;
    background: var(--surface2); border: 1px solid var(--border);
    border-radius: var(--radius-sm); cursor: pointer;
    font-size: 0.7rem; color: var(--text3); font-weight: 600;
    transition: all 0.15s;
  }
  .up-action-btn:hover { background: var(--surface3); color: var(--text2); border-color: var(--border); }
  .up-action-btn span:first-child { font-size: 1.1rem; }
  .up-action-btn.danger { color: var(--red); }
  .up-action-btn.danger:hover { background: rgba(239,68,68,0.06); border-color: rgba(239,68,68,0.2); }

  /* Info rows */
  .up-section {
    padding: 14px 18px;
    border-bottom: 1px solid var(--border);
  }
  .up-section-label {
    font-size: 0.68rem; font-weight: 700;
    color: var(--text3); text-transform: uppercase;
    letter-spacing: 0.1em; margin-bottom: 10px;
  }
  .up-info-row {
    display: flex; align-items: center; gap: 10px;
    padding: 6px 0;
    font-size: 0.82rem;
  }
  .up-info-icon { font-size: 0.9rem; width: 20px; text-align: center; flex-shrink: 0; }
  .up-info-val { color: var(--text2); }

  /* Members list */
  .up-member {
    display: flex; align-items: center; gap: 10px;
    padding: 7px 0;
  }
  .up-member-avatar {
    width: 32px; height: 32px; border-radius: 50%;
    display: flex; align-items: center; justify-content: center;
    font-family: 'Syne', sans-serif; font-weight: 700;
    font-size: 0.72rem; color: #fff; flex-shrink: 0;
  }
  .up-member-avatar[data-seed="0"] { background: linear-gradient(135deg,#f59e0b,#ef4444); }
  .up-member-avatar[data-seed="1"] { background: linear-gradient(135deg,#6366f1,#8b5cf6); }
  .up-member-avatar[data-seed="2"] { background: linear-gradient(135deg,#10b981,#3b82f6); }
  .up-member-avatar[data-seed="3"] { background: linear-gradient(135deg,#ec4899,#f97316); }
  .up-member-avatar[data-seed="4"] { background: linear-gradient(135deg,#14b8a6,#6366f1); }
  .up-member-name { font-size: 0.82rem; font-weight: 500; color: var(--text); flex: 1; }
  .up-role-badge {
    font-size: 0.65rem; font-weight: 700; padding: 1px 7px;
    border-radius: 8px; text-transform: uppercase; letter-spacing: 0.06em;
  }
  .up-role-badge.admin { background: rgba(251,146,60,0.12); color: var(--amber); border: 1px solid rgba(251,146,60,0.2); }
  .up-role-badge.member { background: var(--surface2); color: var(--text3); border: 1px solid var(--border); }

  /* Media grid */
  .up-media-grid {
    display: grid; grid-template-columns: repeat(3, 1fr);
    gap: 3px; border-radius: 6px; overflow: hidden;
  }
  .up-media-item {
    aspect-ratio: 1; overflow: hidden; cursor: pointer; position: relative;
    background: var(--surface2);
  }
  .up-media-item img {
    width: 100%; height: 100%; object-fit: cover;
    transition: transform 0.2s ease;
  }
  .up-media-item:hover img { transform: scale(1.08); }
  .up-media-empty {
    font-size: 0.78rem; color: var(--text3); font-style: italic;
    padding: 8px 0;
  }
`;

function getInitials(n = "") { return n.split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase(); }
function getSeed(n = "") { return n.charCodeAt(0) % 5; }

function formatLastSeen(ts) {
  if (!ts) return "Unknown";
  const d = new Date(ts);
  const now = new Date();
  const diff = (now - d) / 1000;
  if (diff < 60) return "Just now";
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return d.toLocaleDateString();
}

export default function UserProfilePanel({ user, currentUser, onClose }) {
  const { onlineUsers,socket} = useSocket();
  const [members, setMembers] = useState([]);
  const [media, setMedia]     = useState([]);
  const [muted, setMuted]     = useState(false);
  
  const [liveLastSeen, setLiveLastSeen] = useState(null);

  useEffect(() => {
    setLiveLastSeen(null);
    if (!socket) return;
    const targetId = user?.other_user?.user_id ?? user?.user_id;
    const onOffline = ({ user_id }) => {
      if (user_id === targetId) setLiveLastSeen(new Date().toISOString());
    };
    socket.on("user_offline", onOffline);
    return () => socket.off("user_offline", onOffline);
  }, [socket, user]);

  const isGroup = user?.type === "group" || !!user?.group_id;
  const name = user?.name || user?.group_name || user?.username || "Unknown";
  const img  = user?.group_icon || user?.profile_pic;
  const seed = getSeed(name);
  const isOnline = !isGroup && onlineUsers?.has(user?.user_id || user?.other_user_id);

// Load members for groups
  useEffect(() => {
    const gid = user?.group_id;
    if (!gid) return;
    (async () => {
      try {
        const { default: api } = await import("../../utils/api");
        const res = await api.get(`/rooms/${gid}/members`);
        setMembers(res.data || []);
      } catch {}
    })();
  }, [user?.group_id]);

  // Load shared media
  useEffect(() => {
    const otherId = user?.other_user?.user_id ?? user?.user_id;
    const gid = user?.group_id;

    (async () => {
      try {
        const { default: api } = await import("../../utils/api");
        let res;
        if (gid) {
          res = await api.get(`/groups/${gid}/media`);
        } else if (otherId) {
          res = await api.get(`/messages/${otherId}/media`);
        } else {
          setMedia([]);
          return;
        }
        setMedia(res.data || []);
      } catch {
        setMedia([]);
      }
    })();
  }, [user]);

  if (!user) return null;
 console.log("PROFILE USER:", user?.username, "last_seen:", user?.last_seen, "liveLastSeen:", liveLastSeen);
  return (
    <>
      <style>{S}</style>
      <div className="up-root">
        <div className="up-header">
          <span className="up-header-title">{isGroup ? "Group Info" : "Profile"}</span>
          <button className="up-close" onClick={onClose}>✕</button>
        </div>

        <div className="up-body">
          {/* Hero */}
          <div className="up-hero">
            <div className="up-avatar-wrap">
              <div className="up-avatar" data-seed={seed}>
                {img ? <img src={img} alt={name} /> : getInitials(name)}
              </div>
              {isOnline && <span className="up-online-badge" />}
            </div>
            <div className="up-name">{name}</div>
            {!isGroup && user?.username && (
              <div className="up-username">@{user.username}</div>
            )}
            {user?.bio && <div className="up-bio">{user.bio}</div>}
            {user?.is_verified && (
              <span className="up-verified">✓ Verified</span>
            )}

            {/* Actions */}
            <div className="up-actions">
              <button className={`up-action-btn${muted ? " active" : ""}`} onClick={() => setMuted(p => !p)}>
                <span>{muted ? "🔔" : "🔕"}</span>
                <span>{muted ? "Unmute" : "Mute"}</span>
              </button>
              {!isGroup && (
                <>
                  <button className="up-action-btn danger">
                    <span>🚫</span>
                    <span>Block</span>
                  </button>
                  <button className="up-action-btn danger">
                    <span>⚑</span>
                    <span>Report</span>
                  </button>
                </>
              )}
            </div>
          </div>

          {/* User info */}
          {!isGroup && (
            <div className="up-section">
              <div className="up-section-label">Info</div>
              <div className="up-info-row">
                <span className="up-info-icon">📧</span>
                <span className="up-info-val">{user.email || "—"}</span>
              </div>
              <div className="up-info-row">
                <span className="up-info-icon">🕐</span>
                <span className="up-info-val">
                  {isOnline ? <span style={{ color: "var(--green)" }}>Online now</span> : `Last seen ${formatLastSeen(liveLastSeen || user.last_seen)}`}
                </span>
              </div>
              {user.account_type && (
                <div className="up-info-row">
                  <span className="up-info-icon">🏷</span>
                  <span className="up-info-val" style={{ textTransform: "capitalize" }}>{user.account_type}</span>
                </div>
              )}
            </div>
          )}

          {/* Group description */}
          {isGroup && user.group_description && (
            <div className="up-section">
              <div className="up-section-label">About</div>
              <div style={{ fontSize: "0.82rem", color: "var(--text2)", lineHeight: 1.5 }}>
                {user.group_description}
              </div>
            </div>
          )}

          {/* Group members */}
          {isGroup && (
            <div className="up-section">
              <div className="up-section-label">Members ({members.length || user.member_count || 0})</div>
              {members.slice(0, 12).map(m => (
                <div className="up-member" key={m.user_id}>
                  <div className="up-member-avatar" data-seed={getSeed(m.username || "")}>
                    {m.profile_pic
                      ? <img src={m.profile_pic} alt="" style={{ width: "100%", height: "100%", borderRadius: "50%", objectFit: "cover" }} />
                      : getInitials(m.username || "")}
                  </div>
                  <span className="up-member-name">{m.username}</span>
                  <span className={`up-role-badge ${m.role === "admin" ? "admin" : "member"}`}>{m.role || "member"}</span>
                </div>
              ))}
              {members.length > 12 && (
                <div style={{ fontSize: "0.78rem", color: "var(--text3)", paddingTop: 6 }}>
                  +{members.length - 12} more members
                </div>
              )}
            </div>
          )}

          {/* Shared media */}
        <div className="up-section">
            <div className="up-section-label">Shared Media</div>
            {media.length > 0 ? (
              <div className="up-media-grid">
                {media.slice(0, 9).map((m, i) => {
                  const fullUrl = `http://localhost:8000${m.url}`;
                  return (
                    <div className="up-media-item" key={i} onClick={() => window.open(fullUrl, "_blank")}>
                      {m.type === "image" ? (
                        <img src={fullUrl} alt="" />
                      ) : (
                        <div style={{ display:"flex", alignItems:"center", justifyContent:"center", height:"100%", fontSize:"1.6rem" }}>
                          {m.type === "audio" ? "🎵" : "📎"}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="up-media-empty">No shared media yet</div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}