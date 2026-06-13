import { useState, useEffect, useCallback } from "react";
import { getAdminUsers, verifyUser, banUser } from "../../utils/api";

const ROLES = ["All", "user", "business", "admin", "banned"];
const STATUSES = ["All", "Online", "Verified"];
const PER_PAGE = 20;

const RoleBadge = ({ role }) => {
  const map = {
    admin: { bg: "rgba(155,114,240,0.15)", color: "#9b72f0", label: "Admin" },
    business: { bg: "rgba(16,185,129,0.12)", color: "#10b981", label: "Business" },
    user: { bg: "rgba(255,255,255,0.06)", color: "rgba(255,255,255,0.4)", label: "User" },
    banned: { bg: "rgba(239,68,68,0.12)", color: "#f87171", label: "Banned" },
  };
  const s = map[role] || map.user;
  return (
    <span style={{
      padding: "3px 9px", borderRadius: 999,
      background: s.bg, color: s.color,
      fontSize: 10, fontWeight: 700,
      textTransform: "uppercase", letterSpacing: "0.06em",
    }}>
      {s.label}
    </span>
  );
};

const ConfirmModal = ({ title, message, onConfirm, onCancel, danger }) => (
  <div style={{
    position: "fixed", inset: 0, zIndex: 1000,
    background: "rgba(0,0,0,0.6)", backdropFilter: "blur(4px)",
    display: "flex", alignItems: "center", justifyContent: "center",
  }}>
    <div style={{
      background: "#1a1630",
      border: "1px solid rgba(155,114,240,0.2)",
      borderRadius: 16,
      padding: "28px 32px",
      width: 360,
      textAlign: "center",
    }}>
      <div style={{ fontSize: 40, marginBottom: 12 }}>{danger ? "⚠️" : "❓"}</div>
      <h3 style={{ fontFamily: "Syne, sans-serif", color: "#fff", fontSize: 17, margin: "0 0 8px" }}>{title}</h3>
      <p style={{ color: "rgba(255,255,255,0.45)", fontSize: 13, margin: "0 0 24px", lineHeight: 1.5 }}>{message}</p>
      <div style={{ display: "flex", gap: 10, justifyContent: "center" }}>
        <button onClick={onCancel} style={{
          padding: "9px 20px", borderRadius: 9, border: "1px solid rgba(255,255,255,0.1)",
          background: "transparent", color: "rgba(255,255,255,0.5)", cursor: "pointer", fontSize: 13,
        }}>
          Cancel
        </button>
        <button onClick={onConfirm} style={{
          padding: "9px 20px", borderRadius: 9, border: "none",
          background: danger ? "#ef4444" : "#9b72f0",
          color: "#fff", cursor: "pointer", fontSize: 13, fontWeight: 600,
        }}>
          Confirm
        </button>
      </div>
    </div>
  </div>
);

const UsersPage = () => {
  const [users, setUsers] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);

  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");

  const [confirmModal, setConfirmModal] = useState(null);
  const [actionLoading, setActionLoading] = useState(null);
  const [loadError, setLoadError] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const params = { page };
      if (search) params.q = search;
      if (roleFilter !== "All") params.role = roleFilter;
      if (statusFilter === "Online") params.is_online = true;
      const res = await getAdminUsers(params);
      let result = res.data.users || [];
      if (statusFilter === "Verified") result = result.filter(u => u.is_verified);
      setUsers(result);
      setTotal(res.data.total || 0);
    } catch (err) {
      console.error("Load users failed:", err);
      setLoadError("Failed to load users. Session expired? Refresh page.");
    }
    setLoading(false);
  }, [page, search, roleFilter, statusFilter]);

  useEffect(() => { load(); }, [load]);

  // Debounce search
  useEffect(() => {
    const t = setTimeout(load, 350);
    return () => clearTimeout(t);
  }, [search]);

  const handleVerify = async (userId) => {
    setActionLoading(userId + "_verify");
    try { await verifyUser(userId); await load(); } catch {}
    setActionLoading(null);
  };

  const handleBan = async (userId) => {
    setActionLoading(userId + "_ban");
    try { await banUser(userId); await load(); } catch {}
    setActionLoading(null);
    setConfirmModal(null);
  };

  const totalPages = Math.ceil(total / PER_PAGE);

  return (
    <div style={{ maxWidth: 1200 }}>
      {confirmModal && (
        <ConfirmModal
          title={confirmModal.title}
          message={confirmModal.message}
          danger={confirmModal.danger}
          onConfirm={confirmModal.onConfirm}
          onCancel={() => setConfirmModal(null)}
        />
      )}

      {/* Header */}
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontFamily: "Syne, sans-serif", fontSize: 26, fontWeight: 800, color: "#fff", margin: "0 0 4px" }}>
          Users
        </h1>
        <p style={{ color: "rgba(255,255,255,0.35)", fontSize: 13, margin: 0 }}>
          {total} total users registered
        </p>
      </div>

      {/* Filters */}
      <div style={{ display: "flex", gap: 12, marginBottom: 20, flexWrap: "wrap", alignItems: "center" }}>
        {/* Search */}
        <input
          value={search}
          onChange={e => { setSearch(e.target.value); setPage(1); }}
          placeholder="🔍  Search by name or email..."
          style={{
            flex: 1, minWidth: 220, padding: "9px 14px",
            background: "#1a1630", border: "1px solid rgba(155,114,240,0.2)",
            borderRadius: 10, color: "#fff", fontSize: 13,
            outline: "none", fontFamily: "Instrument Sans, sans-serif",
          }}
        />

        {/* Role filter */}
        <div style={{ display: "flex", gap: 4 }}>
          {ROLES.map(r => (
            <button key={r} onClick={() => { setRoleFilter(r); setPage(1); }} style={{
              padding: "7px 12px", borderRadius: 8, border: "none", cursor: "pointer",
              fontSize: 12, fontWeight: 600,
              background: roleFilter === r ? "rgba(155,114,240,0.2)" : "rgba(255,255,255,0.04)",
              color: roleFilter === r ? "#9b72f0" : "rgba(255,255,255,0.4)",
            }}>{r}</button>
          ))}
        </div>

        {/* Status filter */}
        <div style={{ display: "flex", gap: 4 }}>
          {STATUSES.map(s => (
            <button key={s} onClick={() => { setStatusFilter(s); setPage(1); }} style={{
              padding: "7px 12px", borderRadius: 8, border: "none", cursor: "pointer",
              fontSize: 12, fontWeight: 600,
              background: statusFilter === s ? "rgba(16,185,129,0.15)" : "rgba(255,255,255,0.04)",
              color: statusFilter === s ? "#10b981" : "rgba(255,255,255,0.4)",
            }}>{s}</button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div style={{
        background: "#1a1630",
        border: "1px solid rgba(155,114,240,0.12)",
        borderRadius: 16,
        overflow: "hidden",
      }}>
        {/* Table header */}
        <div style={{
          display: "grid",
          gridTemplateColumns: "2fr 2fr 100px 80px 80px 140px",
          padding: "12px 20px",
          background: "rgba(155,114,240,0.06)",
          borderBottom: "1px solid rgba(155,114,240,0.1)",
          fontSize: 11,
          fontWeight: 700,
          color: "rgba(255,255,255,0.3)",
          textTransform: "uppercase",
          letterSpacing: "0.07em",
          gap: 12,
        }}>
          <span>User</span>
          <span>Email</span>
          <span>Role</span>
          <span>Online</span>
          <span>Verified</span>
          <span>Actions</span>
        </div>

{loading && (
          <div style={{ padding: "32px", textAlign: "center", color: "rgba(255,255,0.3)", fontSize: 13 }}>
            Loading...
          </div>
        )}

        {loadError && (
          <div style={{ padding: "32px", textAlign: "center" }}>
            <div style={{ fontSize: 18, color: "#f87171", marginBottom: 8 }}>⚠️</div>
            <div style={{ color: "rgba(255,255,255,0.8)", fontSize: 14, marginBottom: 12 }}>
              {loadError}
            </div>
            <button onClick={load} style={{
              padding: "8px 20px", background: "rgba(155,114,240,0.2)", 
              border: "1px solid #9b72f0", color: "#9b72f0", borderRadius: 8,
              cursor: "pointer", fontWeight: 600
            }}>
              Retry
            </button>
          </div>
        )}

        {!loading && !loadError && users.length === 0 && (
          <div style={{ padding: "32px", textAlign: "center", color: "rgba(255,255,255,0.3)", fontSize: 13 }}>
            No users found
          </div>
        )}

        {users.map((u, i) => (
          <div
            key={u.user_id}
            style={{
              display: "grid",
              gridTemplateColumns: "2fr 2fr 100px 80px 80px 140px",
              padding: "13px 20px",
              gap: 12,
              alignItems: "center",
              borderBottom: i < users.length - 1 ? "1px solid rgba(255,255,255,0.04)" : "none",
              transition: "background 0.15s",
            }}
            onMouseEnter={e => e.currentTarget.style.background = "rgba(155,114,240,0.04)"}
            onMouseLeave={e => e.currentTarget.style.background = "transparent"}
          >
            {/* User */}
            <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
              <div style={{
                width: 34, height: 34, borderRadius: "50%", flexShrink: 0,
                background: "linear-gradient(135deg, #9b72f0, #7c3aed)",
                display: "flex", alignItems: "center", justifyContent: "center",
                color: "#fff", fontSize: 12, fontWeight: 700,
              }}>
                {u.username?.[0]?.toUpperCase()}
              </div>
              <span style={{ fontSize: 13, fontWeight: 600, color: "#fff", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {u.username}
              </span>
            </div>

            {/* Email */}
            <span style={{ fontSize: 12, color: "rgba(255,255,255,0.4)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {u.email}
            </span>

            {/* Role */}
            <RoleBadge role={u.role} />

            {/* Online */}
            <span style={{ fontSize: 18 }}>{u.is_online ? "🟢" : "⚪"}</span>

            {/* Verified */}
            <span style={{ fontSize: 18 }}>{u.is_verified ? "✅" : "❌"}</span>

            {/* Actions */}
            <div style={{ display: "flex", gap: 6 }}>
              {!u.is_verified && u.role !== "banned" && (
                <button
                  onClick={() => handleVerify(u.user_id)}
                  disabled={actionLoading === u.user_id + "_verify"}
                  style={{
                    padding: "5px 10px", borderRadius: 7, border: "none",
                    background: "rgba(16,185,129,0.12)", color: "#10b981",
                    cursor: "pointer", fontSize: 11, fontWeight: 600,
                  }}
                >
                  {actionLoading === u.user_id + "_verify" ? "..." : "✓ Verify"}
                </button>
              )}
              {u.role !== "banned" && u.role !== "admin" && (
                <button
                  onClick={() => setConfirmModal({
                    title: "Ban User",
                    message: `Are you sure you want to ban ${u.username}? They won't be able to log in.`,
                    danger: true,
                    onConfirm: () => handleBan(u.user_id),
                  })}
                  style={{
                    padding: "5px 10px", borderRadius: 7, border: "none",
                    background: "rgba(239,68,68,0.1)", color: "#f87171",
                    cursor: "pointer", fontSize: 11, fontWeight: 600,
                  }}
                >
                  🚫 Ban
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div style={{ display: "flex", justifyContent: "center", gap: 8, marginTop: 16 }}>
          <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
            style={paginBtnStyle(page === 1)}>← Prev</button>
          <span style={{ padding: "7px 14px", color: "rgba(255,255,255,0.4)", fontSize: 13 }}>
            {page} / {totalPages}
          </span>
          <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}
            style={paginBtnStyle(page === totalPages)}>Next →</button>
        </div>
      )}
    </div>
  );
};

const paginBtnStyle = (disabled) => ({
  padding: "7px 14px", borderRadius: 8, border: "1px solid rgba(155,114,240,0.2)",
  background: "rgba(155,114,240,0.08)", color: disabled ? "rgba(255,255,255,0.2)" : "#9b72f0",
  cursor: disabled ? "not-allowed" : "pointer", fontSize: 13, fontWeight: 600,
});

export default UsersPage;