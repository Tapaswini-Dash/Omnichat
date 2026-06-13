import { useState, useEffect } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { getAdminStats } from "../../utils/api";

const NAV = [
  { to: "/admin", label: "Dashboard", icon: "⚡", end: true },
  { to: "/admin/users", label: "Users", icon: "👥", key: "total_users" },
  { to: "/admin/businesses", label: "Businesses", icon: "🏢", key: "total_businesses" },
  { to: "/admin/security-logs", label: "Security Logs", icon: "🛡️" },
];

const AdminLayout = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    if (!user || user.role !== "admin") {
      navigate("/auth");
      return;
    }
    fetchStats();
    const interval = setInterval(fetchStats, 30000);
    return () => clearInterval(interval);
  }, []);

  const fetchStats = async () => {
    try {
      const res = await getAdminStats();
      setStats(res.data);
    } catch {}
  };

  const handleLogout = async () => {
    await logout();
    navigate("/auth");
  };

  const pendingCount = stats?.pending_verifications || 0;

  return (
    <div style={{ display: "flex", height: "100vh", background: "#0d0b18", fontFamily: "Instrument Sans, sans-serif", overflow: "hidden" }}>

      {/* ── Sidebar ─────────────────────────────────────────────────────── */}
      <aside style={{
        width: collapsed ? 64 : 240,
        background: "#15112a",
        borderRight: "1px solid rgba(155,114,240,0.15)",
        display: "flex",
        flexDirection: "column",
        transition: "width 0.25s ease",
        flexShrink: 0,
        overflow: "hidden",
      }}>

        {/* Header */}
        <div style={{
          padding: collapsed ? "20px 0" : "20px 16px",
          borderBottom: "1px solid rgba(155,114,240,0.12)",
          display: "flex",
          alignItems: "center",
          justifyContent: collapsed ? "center" : "space-between",
          gap: 10,
        }}>
          {!collapsed && (
            <div>
              <div style={{
                fontFamily: "Syne, sans-serif",
                fontWeight: 800,
                fontSize: 18,
                color: "#9b72f0",
                letterSpacing: "-0.02em",
              }}>
                OmniChat
              </div>
              <div style={{ fontSize: 10, color: "rgba(255,255,255,0.3)", letterSpacing: "0.1em", textTransform: "uppercase" }}>
                Admin Panel
              </div>
            </div>
          )}
          <button
            onClick={() => setCollapsed(v => !v)}
            style={{
              background: "rgba(155,114,240,0.1)",
              border: "none",
              borderRadius: 8,
              color: "#9b72f0",
              cursor: "pointer",
              width: 32,
              height: 32,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 14,
              flexShrink: 0,
            }}
          >
            {collapsed ? "→" : "←"}
          </button>
        </div>

        {/* Pending verifications alert */}
        {pendingCount > 0 && !collapsed && (
          <div style={{
            margin: "12px 12px 0",
            padding: "10px 12px",
            background: "rgba(239,68,68,0.12)",
            border: "1px solid rgba(239,68,68,0.3)",
            borderRadius: 10,
            fontSize: 12,
            color: "#f87171",
            display: "flex",
            alignItems: "center",
            gap: 8,
          }}>
            <span style={{ fontSize: 16 }}>🔔</span>
            <span><strong>{pendingCount}</strong> pending verification{pendingCount > 1 ? "s" : ""}</span>
          </div>
        )}

        {/* Nav */}
        <nav style={{ flex: 1, padding: "12px 8px", display: "flex", flexDirection: "column", gap: 2 }}>
          {NAV.map(({ to, label, icon, end, key }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              style={({ isActive }) => ({
                display: "flex",
                alignItems: "center",
                gap: 10,
                padding: collapsed ? "10px 0" : "10px 12px",
                justifyContent: collapsed ? "center" : "flex-start",
                borderRadius: 10,
                textDecoration: "none",
                fontWeight: 600,
                fontSize: 13,
                transition: "all 0.15s",
                background: isActive ? "rgba(155,114,240,0.18)" : "transparent",
                color: isActive ? "#9b72f0" : "rgba(255,255,255,0.5)",
                borderLeft: isActive ? "3px solid #9b72f0" : "3px solid transparent",
              })}
              title={collapsed ? label : undefined}
            >
              <span style={{ fontSize: 18, flexShrink: 0 }}>{icon}</span>
              {!collapsed && (
                <span style={{ flex: 1 }}>{label}</span>
              )}
              {!collapsed && key && stats?.[key] > 0 && (
                <span style={{
                  background: "rgba(155,114,240,0.2)",
                  color: "#9b72f0",
                  borderRadius: 999,
                  padding: "2px 8px",
                  fontSize: 11,
                  fontWeight: 700,
                }}>
                  {stats[key]}
                </span>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Bottom: user + logout */}
        <div style={{
          padding: collapsed ? "12px 0" : "12px 12px",
          borderTop: "1px solid rgba(155,114,240,0.12)",
          display: "flex",
          alignItems: "center",
          gap: 10,
          justifyContent: collapsed ? "center" : "flex-start",
        }}>
          <div style={{
            width: 32, height: 32, borderRadius: "50%",
            background: "linear-gradient(135deg, #9b72f0, #7c3aed)",
            display: "flex", alignItems: "center", justifyContent: "center",
            color: "#fff", fontSize: 13, fontWeight: 700, flexShrink: 0,
          }}>
            {user?.username?.[0]?.toUpperCase() || "A"}
          </div>
          {!collapsed && (
            <>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 13, fontWeight: 600, color: "#fff", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                  {user?.username}
                </div>
                <div style={{ fontSize: 10, color: "#9b72f0", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.05em" }}>
                  Admin
                </div>
              </div>
              <button
                onClick={handleLogout}
                title="Logout"
                style={{
                  background: "rgba(239,68,68,0.1)",
                  border: "none",
                  borderRadius: 7,
                  color: "#f87171",
                  cursor: "pointer",
                  padding: "6px 8px",
                  fontSize: 14,
                }}
              >
                ⏻
              </button>
            </>
          )}
        </div>
      </aside>

      {/* ── Main content ─────────────────────────────────────────────────── */}
      <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>

        {/* Severity bar */}
        {pendingCount > 0 && (
          <div style={{
            background: "linear-gradient(90deg, rgba(239,68,68,0.9), rgba(220,38,38,0.9))",
            padding: "8px 24px",
            display: "flex",
            alignItems: "center",
            gap: 10,
            fontSize: 13,
            color: "#fff",
            fontWeight: 600,
          }}>
            <span>🚨</span>
            <span>{pendingCount} business{pendingCount > 1 ? "es" : ""} awaiting verification</span>
            <NavLink to="/admin/businesses" style={{ marginLeft: "auto", color: "#fff", textDecoration: "underline", fontSize: 12 }}>
              Review now →
            </NavLink>
          </div>
        )}

        {/* Topbar */}
        <header style={{
          padding: "0 24px",
          height: 60,
          background: "#15112a",
          borderBottom: "1px solid rgba(155,114,240,0.12)",
          display: "flex",
          alignItems: "center",
          gap: 16,
          flexShrink: 0,
        }}>
          <div style={{ flex: 1 }}>
            <span style={{ fontFamily: "Syne, sans-serif", fontWeight: 700, fontSize: 16, color: "#fff" }}>
              Admin Control Center
            </span>
          </div>

          {/* Status dot */}
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{
              width: 8, height: 8, borderRadius: "50%",
              background: pendingCount > 0 ? "#ef4444" : "#10b981",
              boxShadow: `0 0 8px ${pendingCount > 0 ? "#ef4444" : "#10b981"}`,
              animation: "pulse 2s infinite",
            }} />
            <span style={{ fontSize: 12, color: "rgba(255,255,255,0.4)" }}>
              {pendingCount > 0 ? `${pendingCount} pending` : "All clear"}
            </span>
          </div>

          {/* Online count */}
          {stats && (
            <div style={{
              padding: "5px 12px",
              background: "rgba(16,185,129,0.1)",
              border: "1px solid rgba(16,185,129,0.2)",
              borderRadius: 999,
              fontSize: 12,
              color: "#10b981",
              fontWeight: 600,
            }}>
              🟢 {stats.online_now} online
            </div>
          )}
        </header>

        {/* Page content */}
        <main style={{ flex: 1, overflow: "auto", padding: "24px" }}>
          <Outlet context={{ stats, refetchStats: fetchStats }} />
        </main>
      </div>

      <style>{`
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.4; }
        }
        * { box-sizing: border-box; }
        ::-webkit-scrollbar { width: 6px; height: 6px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: rgba(155,114,240,0.3); border-radius: 3px; }
      `}</style>
    </div>
  );
};

export default AdminLayout;