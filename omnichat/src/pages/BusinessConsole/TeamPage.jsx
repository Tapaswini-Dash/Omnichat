import { useState, useEffect } from "react";
import api from "../../utils/api";
import { useAuth } from "../../context/AuthContext";

const ROLES = ["owner", "admin", "member"];

const ROLE_PERMS = {
  owner:  ["Manage billing", "Delete business", "Manage all members", "All admin permissions"],
  admin:  ["Create/delete channels", "Send broadcasts", "Manage support tickets", "Invite members"],
  member: ["View channels", "Send messages", "View broadcasts", "Submit support tickets"],
};

const ROLE_COLORS = {
  owner:  { bg: "rgba(240,168,48,0.12)",  color: "#F0A830", border: "rgba(240,168,48,0.3)" },
  admin:  { bg: "rgba(155,114,240,0.12)", color: "#9B72F0", border: "rgba(155,114,240,0.3)" },
  member: { bg: "rgba(107,97,138,0.1)",   color: "#6B618A", border: "rgba(107,97,138,0.2)" },
};

function RoleBadge({ role }) {
  const c = ROLE_COLORS[role] || ROLE_COLORS.member;
  return (
    <span style={{ padding: "3px 10px", borderRadius: 100, fontSize: 11, fontWeight: 600, background: c.bg, color: c.color, border: `1px solid ${c.border}` }}>
      {role}
    </span>
  );
}

export default function TeamPage() {
  const { user } = useAuth();
  const [members, setMembers]           = useState([]);
  const [loading, setLoading]           = useState(true);
  const [loadError, setLoadError]       = useState("");
  const [inviteEmail, setInviteEmail]   = useState("");
  const [inviting, setInviting]         = useState(false);
  const [inviteMsg, setInviteMsg]       = useState({ type: "", text: "" }); // type: success|error
  const [removeConfirm, setRemoveConfirm] = useState(null);
  const [removeError, setRemoveError]   = useState("");
  const [showPerms, setShowPerms]       = useState(false);
  const [roleErrors, setRoleErrors]     = useState({}); // user_id → error string

  useEffect(() => { fetchMembers(); }, []);

  const fetchMembers = async () => {
    setLoading(true);
    setLoadError("");
    try {
      const res = await api.get("/business/me/team");
      setMembers(res.data || []);
    } catch (e) {
      setLoadError(e?.response?.data?.detail || "Failed to load team members.");
    }
    setLoading(false);
  };

  const changeRole = async (userId, newRole) => {
    // Optimistic update
    setMembers(prev => prev.map(m => m.user_id === userId ? { ...m, role: newRole } : m));
    setRoleErrors(prev => ({ ...prev, [userId]: "" }));
    try {
      await api.patch(`/business/me/team/${userId}`, { role: newRole });
    } catch (e) {
      // Revert
      await fetchMembers();
      setRoleErrors(prev => ({
        ...prev,
        [userId]: e?.response?.data?.detail || "Failed to update role.",
      }));
    }
  };

  const removeMember = async (userId) => {
    setRemoveError("");
    try {
      await api.delete(`/business/me/team/${userId}`);
      setMembers(prev => prev.filter(m => m.user_id !== userId));
      setRemoveConfirm(null);
    } catch (e) {
      setRemoveError(e?.response?.data?.detail || "Failed to remove member. Please try again.");
    }
  };

  const sendInvite = async () => {
    if (!inviteEmail.trim() || inviting) return;
    setInviting(true);
    setInviteMsg({ type: "", text: "" });
    try {
      const res = await api.post("/business/me/team/invite", { email: inviteEmail });
      setInviteMsg({ type: "success", text: `✓ ${res.data.message || "Invite sent!"}` });
      setInviteEmail("");
      // Refresh so new member appears in the table
      fetchMembers();
    } catch (e) {
      setInviteMsg({
        type: "error",
        text: e?.response?.data?.detail || "Failed to send invite. Check the email address.",
      });
    }
    setInviting(false);
    setTimeout(() => setInviteMsg({ type: "", text: "" }), 4000);
  };

  const formatLastSeen = (iso) => {
    try {
      const diff = Date.now() - new Date(iso).getTime();
      if (diff < 60000)     return "Just now";
      if (diff < 3600000)   return `${Math.floor(diff / 60000)}m ago`;
      if (diff < 86400000)  return `${Math.floor(diff / 3600000)}h ago`;
      return `${Math.floor(diff / 86400000)}d ago`;
    } catch { return ""; }
  };

  const isOwner = members.find(m => m.user_id === user?.user_id)?.role === "owner";

  return (
    <div style={{ fontFamily: "'DM Sans', sans-serif", color: "#EDE8FF" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Syne:wght@700;800&family=DM+Sans:wght@300;400;500;600&display=swap');
        .team-header { display:flex;align-items:flex-start;justify-content:space-between;margin-bottom:24px;flex-wrap:wrap;gap:12px; }
        .team-title { font-family:'Syne',sans-serif;font-size:20px;font-weight:800;color:#EDE8FF; }
        .invite-row { display:flex;gap:8px;align-items:center;background:#13101E;border-radius:12px;padding:12px 16px;border:1px solid rgba(255,255,255,0.05);margin-bottom:8px;flex-wrap:wrap; }
        .invite-input { flex:1;min-width:200px;background:#1A1628;border:1px solid rgba(255,255,255,0.08);border-radius:9px;padding:9px 14px;color:#EDE8FF;font-size:13px;font-family:'DM Sans',sans-serif;outline:none;transition:border-color 0.15s; }
        .invite-input:focus { border-color:rgba(46,196,160,0.4); }
        .invite-input::placeholder { color:#6B618A; }
        .invite-btn { background:rgba(46,196,160,0.15);border:1px solid rgba(46,196,160,0.3);color:#2EC4A0;border-radius:9px;padding:9px 18px;cursor:pointer;font-size:13px;font-weight:600;font-family:'DM Sans',sans-serif;transition:all 0.15s;white-space:nowrap; }
        .invite-btn:hover { background:rgba(46,196,160,0.22); }
        .invite-btn:disabled { opacity:0.5;cursor:not-allowed; }
        .invite-success { font-size:13px;color:#2EC4A0; }
        .invite-error   { font-size:13px;color:#FF6B6B; }
        .perms-btn { background:rgba(155,114,240,0.1);border:1px solid rgba(155,114,240,0.2);color:#9B72F0;border-radius:9px;padding:9px 16px;cursor:pointer;font-size:13px;font-weight:600;font-family:'DM Sans',sans-serif;transition:all 0.15s; }
        .perms-btn:hover { background:rgba(155,114,240,0.18); }
        .members-table { background:#13101E;border-radius:14px;border:1px solid rgba(255,255,255,0.05);overflow:hidden; }
        .table-head { display:grid;grid-template-columns:1fr 140px 120px 80px;padding:12px 20px;border-bottom:1px solid rgba(255,255,255,0.05);font-size:11px;color:#6B618A;text-transform:uppercase;letter-spacing:0.08em;font-weight:600; }
        .member-row { display:grid;grid-template-columns:1fr 140px 120px 80px;padding:14px 20px;align-items:center;border-bottom:1px solid rgba(255,255,255,0.03);transition:background 0.12s; }
        .member-row:last-child { border-bottom:none; }
        .member-row:hover { background:rgba(255,255,255,0.02); }
        .member-info { display:flex;align-items:center;gap:12px;min-width:0; }
        .member-av { width:36px;height:36px;border-radius:50%;background:linear-gradient(135deg,#9B72F0,#2EC4A0);display:flex;align-items:center;justify-content:center;font-size:14px;font-weight:700;color:#0D0B14;flex-shrink:0;position:relative; }
        .online-dot { position:absolute;bottom:1px;right:1px;width:9px;height:9px;border-radius:50%;background:#2EC4A0;border:2px solid #13101E; }
        .member-name-block { overflow:hidden; }
        .m-name  { font-size:13px;font-weight:600;color:#EDE8FF;white-space:nowrap;overflow:hidden;text-overflow:ellipsis; }
        .m-email { font-size:11px;color:#6B618A;white-space:nowrap;overflow:hidden;text-overflow:ellipsis; }
        .role-select { background:#1A1628;border:1px solid rgba(255,255,255,0.08);color:#EDE8FF;border-radius:8px;padding:5px 10px;font-size:12px;font-family:'DM Sans',sans-serif;cursor:pointer;width:110px; }
        .last-seen-col { font-size:11px;color:#6B618A; }
        .actions-col { display:flex;justify-content:flex-end; }
        .remove-btn { background:none;border:none;cursor:pointer;color:#6B618A;font-size:14px;padding:4px 8px;border-radius:6px;transition:all 0.15s; }
        .remove-btn:hover { color:#FF6B6B;background:rgba(255,107,107,0.08); }
        .role-error { font-size:10px;color:#FF6B6B;margin-top:3px; }
        .load-error { padding:20px;text-align:center;color:#FF6B6B;font-size:13px; }
        .retry-btn { background:none;border:1px solid rgba(255,107,107,0.3);color:#FF6B6B;border-radius:8px;padding:6px 14px;cursor:pointer;font-size:12px;margin-top:10px;font-family:'DM Sans',sans-serif; }
        .modal-overlay { position:fixed;inset:0;z-index:200;background:rgba(0,0,0,0.6);backdrop-filter:blur(5px);display:flex;align-items:center;justify-content:center;padding:20px; }
        .modal-box { background:#13101E;border-radius:16px;border:1px solid rgba(255,255,255,0.08);padding:24px;width:480px;max-width:100%; }
        .modal-title { font-family:'Syne',sans-serif;font-size:16px;font-weight:700;color:#EDE8FF;margin-bottom:20px; }
        .perm-role-card { margin-bottom:14px;background:#1A1628;border-radius:10px;padding:14px 16px; }
        .perm-role-name { font-size:13px;font-weight:700;margin-bottom:8px; }
        .perm-item { display:flex;align-items:center;gap:8px;font-size:12px;color:#9A92B0;margin-bottom:4px; }
        .close-modal-btn { width:100%;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.08);color:#6B618A;border-radius:9px;padding:10px;cursor:pointer;font-size:13px;font-family:'DM Sans',sans-serif;transition:color 0.15s;margin-top:8px; }
        .close-modal-btn:hover { color:#EDE8FF; }
        .confirm-overlay { position:fixed;inset:0;z-index:300;background:rgba(0,0,0,0.7);backdrop-filter:blur(4px);display:flex;align-items:center;justify-content:center;padding:20px; }
        .confirm-box { background:#13101E;border-radius:14px;border:1px solid rgba(255,107,107,0.2);padding:24px;width:360px;max-width:100%;text-align:center; }
        .confirm-icon { font-size:32px;margin-bottom:12px; }
        .confirm-title { font-family:'Syne',sans-serif;font-size:15px;font-weight:700;color:#EDE8FF;margin-bottom:8px; }
        .confirm-sub { font-size:13px;color:#6B618A;margin-bottom:20px; }
        .confirm-error { font-size:12px;color:#FF6B6B;margin-bottom:10px; }
        .confirm-actions { display:flex;gap:10px;justify-content:center; }
        .confirm-cancel { background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.08);color:#6B618A;border-radius:9px;padding:9px 20px;cursor:pointer;font-size:13px;font-family:'DM Sans',sans-serif; }
        .confirm-remove { background:rgba(255,107,107,0.15);border:1px solid rgba(255,107,107,0.3);color:#FF6B6B;border-radius:9px;padding:9px 20px;cursor:pointer;font-size:13px;font-weight:600;font-family:'DM Sans',sans-serif; }
        .skeleton { background:linear-gradient(90deg,#1A1628 25%,#211C34 50%,#1A1628 75%);background-size:200% 100%;animation:shimmer 1.5s infinite;border-radius:8px; }
        @keyframes shimmer { 0%{background-position:200% 0}100%{background-position:-200% 0} }
      `}</style>

      {/* Header */}
      <div className="team-header">
        <div>
          <div className="team-title">Team Members</div>
          <div style={{ fontSize: 13, color: "#6B618A", marginTop: 3 }}>{members.length} members</div>
        </div>
        <button className="perms-btn" onClick={() => setShowPerms(true)}>◎ Permissions Guide</button>
      </div>

      {/* Invite */}
      <div className="invite-row">
        <span style={{ fontSize: 13, color: "#6B618A", whiteSpace: "nowrap" }}>Invite by email:</span>
        <input
          className="invite-input"
          type="email"
          placeholder="teammate@company.com"
          value={inviteEmail}
          onChange={e => setInviteEmail(e.target.value)}
          onKeyDown={e => e.key === "Enter" && sendInvite()}
        />
        <button className="invite-btn" onClick={sendInvite} disabled={!inviteEmail.trim() || inviting}>
          {inviting ? "Sending…" : "Send Invite"}
        </button>
      </div>
      {inviteMsg.text && (
        <div style={{ marginBottom: 16, paddingLeft: 4 }}>
          <span className={inviteMsg.type === "success" ? "invite-success" : "invite-error"}>
            {inviteMsg.text}
          </span>
        </div>
      )}

      {/* Table */}
      <div className="members-table">
        <div className="table-head">
          <span>Member</span>
          <span>Role</span>
          <span>Last Active</span>
          <span />
        </div>

        {loading ? (
          [1,2,3,4].map(i => (
            <div key={i} style={{ padding: "14px 20px", borderBottom: "1px solid rgba(255,255,255,0.03)" }}>
              <div className="skeleton" style={{ height: 36, width: "60%" }} />
            </div>
          ))
        ) : loadError ? (
          <div className="load-error">
            {loadError}
            <br />
            <button className="retry-btn" onClick={fetchMembers}>Retry</button>
          </div>
        ) : members.length === 0 ? (
          <div style={{ padding: 24, textAlign: "center", color: "#6B618A", fontSize: 13 }}>
            No team members yet. Invite someone above.
          </div>
        ) : members.map(m => (
          <div className="member-row" key={m.user_id}>
            <div className="member-info">
              <div className="member-av">
                {(m.username || "?").slice(0, 1).toUpperCase()}
                {m.is_online && <div className="online-dot" />}
              </div>
              <div className="member-name-block">
                <div className="m-name">{m.username}</div>
                <div className="m-email">{m.email}</div>
              </div>
            </div>

            <div>
              {isOwner && m.role !== "owner" ? (
                <div>
                  <select
                    className="role-select"
                    value={m.role}
                    onChange={e => changeRole(m.user_id, e.target.value)}
                  >
                    {ROLES.filter(r => r !== "owner").map(r => (
                      <option key={r} value={r}>{r}</option>
                    ))}
                  </select>
                  {roleErrors[m.user_id] && (
                    <div className="role-error">{roleErrors[m.user_id]}</div>
                  )}
                </div>
              ) : (
                <RoleBadge role={m.role} />
              )}
            </div>

            <div className="last-seen-col">
              {m.is_online
                ? <span style={{ color: "#2EC4A0", fontWeight: 600 }}>● Online</span>
                : formatLastSeen(m.last_seen)}
            </div>

            <div className="actions-col">
              {m.role !== "owner" && m.user_id !== user?.user_id && (
                <button
                  className="remove-btn"
                  onClick={() => { setRemoveConfirm(m); setRemoveError(""); }}
                  title="Remove member"
                >✕</button>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Permissions Modal */}
      {showPerms && (
        <div className="modal-overlay" onClick={e => { if (e.target === e.currentTarget) setShowPerms(false); }}>
          <div className="modal-box">
            <div className="modal-title">◎ Role Permissions</div>
            {ROLES.map(role => {
              const c = ROLE_COLORS[role];
              return (
                <div className="perm-role-card" key={role}>
                  <div className="perm-role-name" style={{ color: c.color }}>
                    {role.charAt(0).toUpperCase() + role.slice(1)}
                  </div>
                  {ROLE_PERMS[role].map(p => (
                    <div className="perm-item" key={p}><span style={{ color: c.color }}>✓</span> {p}</div>
                  ))}
                </div>
              );
            })}
            <button className="close-modal-btn" onClick={() => setShowPerms(false)}>Close</button>
          </div>
        </div>
      )}

      {/* Remove Confirm */}
      {removeConfirm && (
        <div className="confirm-overlay">
          <div className="confirm-box">
            <div className="confirm-icon">⚠️</div>
            <div className="confirm-title">Remove {removeConfirm.username}?</div>
            <div className="confirm-sub">They'll lose access to all channels and business data.</div>
            {removeError && <div className="confirm-error">{removeError}</div>}
            <div className="confirm-actions">
              <button className="confirm-cancel" onClick={() => { setRemoveConfirm(null); setRemoveError(""); }}>
                Cancel
              </button>
              <button className="confirm-remove" onClick={() => removeMember(removeConfirm.user_id)}>
                Remove
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}