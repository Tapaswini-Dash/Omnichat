import { useState } from "react";
import { useSocket } from "../../context/SocketContext";

const S = `
  .ou-root {
    position: relative;
  }

  /* Collapsed pill */
  .ou-pill {
    display: flex; align-items: center; gap: 6px;
    padding: 5px 10px;
    background: var(--surface2);
    border: 1px solid var(--border);
    border-radius: 20px;
    cursor: pointer;
    transition: all 0.15s;
    user-select: none;
  }
  .ou-pill:hover { background: var(--surface3); border-color: rgba(251,146,60,0.2); }
  .ou-pill-dot { width: 7px; height: 7px; border-radius: 50%; background: var(--green); animation: breathe 2s ease-in-out infinite; }
  @keyframes breathe {
    0%,100% { box-shadow: 0 0 0 0 rgba(34,197,94,0.5); }
    50%      { box-shadow: 0 0 0 4px rgba(34,197,94,0); }
  }
  .ou-pill-label { font-size: 0.75rem; font-weight: 600; color: var(--text2); }
  .ou-pill-count {
    background: rgba(34,197,94,0.15);
    border: 1px solid rgba(34,197,94,0.25);
    color: var(--green);
    font-size: 0.65rem; font-weight: 800;
    border-radius: 10px; padding: 1px 6px;
  }
  .ou-chevron { font-size: 0.65rem; color: var(--text3); transition: transform 0.2s; }
  .ou-chevron.open { transform: rotate(180deg); }

  /* Expanded panel */
  .ou-panel {
    position: absolute;
    bottom: calc(100% + 8px);
    left: 0;
    width: 220px;
    background: var(--surface2);
    border: 1px solid var(--border);
    border-radius: var(--radius-sm);
    box-shadow: 0 8px 32px rgba(0,0,0,0.5);
    overflow: hidden;
    animation: fadeUp 0.18s cubic-bezier(0.34,1.56,0.64,1);
    z-index: 50;
  }
  @keyframes fadeUp {
    from { opacity: 0; transform: translateY(8px) scale(0.97); }
    to   { opacity: 1; transform: translateY(0) scale(1); }
  }

  .ou-panel-header {
    padding: 10px 12px 8px;
    font-size: 0.68rem; font-weight: 700;
    color: var(--text3); text-transform: uppercase;
    letter-spacing: 0.1em;
    border-bottom: 1px solid var(--border);
  }

  .ou-list {
    max-height: 220px; overflow-y: auto;
    scrollbar-width: thin; scrollbar-color: var(--surface3) transparent;
  }

  .ou-user {
    display: flex; align-items: center; gap: 9px;
    padding: 8px 12px;
    cursor: pointer;
    transition: background 0.12s;
  }
  .ou-user:hover { background: var(--surface3); }

  .ou-user-avatar {
    width: 30px; height: 30px; border-radius: 50%;
    display: flex; align-items: center; justify-content: center;
    font-family: 'Syne', sans-serif; font-weight: 700;
    font-size: 0.7rem; color: #fff; flex-shrink: 0;
    position: relative;
  }
  .ou-user-avatar[data-seed="0"] { background: linear-gradient(135deg,#f59e0b,#ef4444); }
  .ou-user-avatar[data-seed="1"] { background: linear-gradient(135deg,#6366f1,#8b5cf6); }
  .ou-user-avatar[data-seed="2"] { background: linear-gradient(135deg,#10b981,#3b82f6); }
  .ou-user-avatar[data-seed="3"] { background: linear-gradient(135deg,#ec4899,#f97316); }
  .ou-user-avatar[data-seed="4"] { background: linear-gradient(135deg,#14b8a6,#6366f1); }

  .ou-user-dot {
    position: absolute; bottom: -1px; right: -1px;
    width: 9px; height: 9px; border-radius: 50%;
    background: var(--green); border: 2px solid var(--surface2);
  }

  .ou-user-info { flex: 1; min-width: 0; }
  .ou-user-name {
    font-size: 0.8rem; font-weight: 500; color: var(--text);
    white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  }
  .ou-user-status { font-size: 0.68rem; color: var(--green); }

  .ou-empty {
    padding: 16px 12px;
    font-size: 0.78rem; color: var(--text3);
    text-align: center; font-style: italic;
  }
`;

function getInitials(n = "") { return n.split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase(); }
function getSeed(n = "") { return n.charCodeAt(0) % 5; }

export default function OnlineUsers({ onStartDM }) {
  const { onlineUsers, onlineUserDetails } = useSocket(); // onlineUserDetails = Map<id, user>
  const [open, setOpen] = useState(false);

  // onlineUsers is a Set of user_ids
  const count = onlineUsers?.size || 0;

  // Build display list from onlineUserDetails if available, else just IDs
  const users = onlineUserDetails
    ? Array.from(onlineUserDetails.values())
    : Array.from(onlineUsers || []).map(id => ({ user_id: id, username: `User ${id}` }));

  return (
    <>
      <style>{S}</style>
      <div className="ou-root">
        {open && (
          <>
            <div style={{ position: "fixed", inset: 0, zIndex: 49 }} onClick={() => setOpen(false)} />
            <div className="ou-panel">
              <div className="ou-panel-header">Online Now</div>
              <div className="ou-list">
                {users.length === 0 ? (
                  <div className="ou-empty">No one else online</div>
                ) : (
                  users.map(u => (
                    <div
                      key={u.user_id}
                      className="ou-user"
                      onClick={() => { onStartDM?.(u); setOpen(false); }}
                    >
                      <div className="ou-user-avatar" data-seed={getSeed(u.username || "")}>
                        {u.profile_pic
                          ? <img src={u.profile_pic} alt="" style={{ width: "100%", height: "100%", borderRadius: "50%", objectFit: "cover" }} />
                          : getInitials(u.username || "")}
                        <span className="ou-user-dot" />
                      </div>
                      <div className="ou-user-info">
                        <div className="ou-user-name">{u.username}</div>
                        <div className="ou-user-status">● Online</div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </>
        )}

        <div className="ou-pill" onClick={() => setOpen(p => !p)}>
          <span className="ou-pill-dot" />
          <span className="ou-pill-label">Online</span>
          <span className="ou-pill-count">{count}</span>
          <span className={`ou-chevron${open ? " open" : ""}`}>▲</span>
        </div>
      </div>
    </>
  );
}