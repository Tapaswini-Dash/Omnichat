import { useState, useEffect } from "react";
import { useOutletContext, useNavigate } from "react-router-dom";
import { getAdminStats, getAdminUsers, verifyUser } from "../../utils/api";
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import { formatTime } from "../../utils/formatters";

const KPI = ({ label, value, icon, color, sub }) => (
  <div style={{
    background: "#1a1630",
    border: `1px solid ${color}22`,
    borderRadius: 14,
    padding: "20px 22px",
    display: "flex",
    flexDirection: "column",
    gap: 8,
    position: "relative",
    overflow: "hidden",
  }}>
    <div style={{
      position: "absolute", top: -10, right: -10,
      fontSize: 64, opacity: 0.07, userSelect: "none",
    }}>{icon}</div>
    <div style={{ fontSize: 26, fontWeight: 800, color, fontFamily: "Syne, sans-serif" }}>
      {value ?? "—"}
    </div>
    <div style={{ fontSize: 13, color: "rgba(255,255,255,0.5)", fontWeight: 600 }}>{label}</div>
    {sub && <div style={{ fontSize: 11, color: color + "99" }}>{sub}</div>}
  </div>
);

// Mock growth data — replace with real API when available
const generateGrowthData = () => {
  const data = [];
  const now = new Date();
  for (let i = 29; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    data.push({
      date: d.toLocaleDateString("en", { month: "short", day: "numeric" }),
      users: Math.floor(Math.random() * 20 + 5),
      messages: Math.floor(Math.random() * 200 + 50),
    });
  }
  return data;
};

const AdminDashboard = () => {
  const outletCtx = useOutletContext();
  const navigate = useNavigate();
  const [stats, setStats] = useState(outletCtx?.stats || null);
  const [recentUsers, setRecentUsers] = useState([]);
  const [growthData] = useState(generateGrowthData);
  const [verifying, setVerifying] = useState(null);

  useEffect(() => {
    if (outletCtx?.stats) setStats(outletCtx.stats);
    loadRecentUsers();
  }, [outletCtx]);

  const loadRecentUsers = async () => {
    try {
      const res = await getAdminUsers({ page: 1 });
      setRecentUsers(res.data.users?.slice(0, 8) || []);
    } catch {}
  };

  const handleVerify = async (userId) => {
    setVerifying(userId);
    try {
      await verifyUser(userId);
      await loadRecentUsers();
      outletCtx?.refetchStats?.();
    } catch {}
    setVerifying(null);
  };

  const KPIS = [
    { label: "Total Users", value: stats?.total_users, icon: "👥", color: "#9b72f0" },
    { label: "Total Businesses", value: stats?.total_businesses, icon: "🏢", color: "#10b981" },
    { label: "Total Messages", value: stats?.total_messages?.toLocaleString(), icon: "💬", color: "#3b82f6" },
    { label: "Online Now", value: stats?.online_now, icon: "🟢", color: "#22c55e", sub: "Active right now" },
    { label: "New Today", value: stats?.new_today, icon: "✨", color: "#f59e0b" },
    { label: "Pending Verifications", value: stats?.pending_verifications, icon: "⏳", color: "#ef4444", sub: "Needs review" },
  ];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 24, maxWidth: 1200 }}>

      {/* Page title */}
      <div>
        <h1 style={{ fontFamily: "Syne, sans-serif", fontSize: 26, fontWeight: 800, color: "#fff", margin: 0 }}>
          Dashboard
        </h1>
        <p style={{ color: "rgba(255,255,255,0.35)", fontSize: 13, margin: "4px 0 0" }}>
          Platform overview and recent activity
        </p>
      </div>

      {/* KPI Grid */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(180px, 1fr))", gap: 14 }}>
        {KPIS.map(k => <KPI key={k.label} {...k} />)}
      </div>

      {/* Growth chart */}
      <div style={{
        background: "#1a1630",
        border: "1px solid rgba(155,114,240,0.12)",
        borderRadius: 16,
        padding: "20px 24px",
      }}>
        <h3 style={{ fontFamily: "Syne, sans-serif", color: "#fff", fontSize: 15, fontWeight: 700, margin: "0 0 20px" }}>
          📈 Platform Growth (Last 30 Days)
        </h3>
        <ResponsiveContainer width="100%" height={220}>
          <AreaChart data={growthData}>
            <defs>
              <linearGradient id="gUsers" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#9b72f0" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#9b72f0" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="gMsgs" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
            <XAxis dataKey="date" tick={{ fill: "rgba(255,255,255,0.3)", fontSize: 10 }} tickLine={false} axisLine={false} interval={4} />
            <YAxis tick={{ fill: "rgba(255,255,255,0.3)", fontSize: 10 }} tickLine={false} axisLine={false} />
            <Tooltip
              contentStyle={{ background: "#1e1a38", border: "1px solid rgba(155,114,240,0.2)", borderRadius: 10, fontSize: 12 }}
              labelStyle={{ color: "#fff" }}
            />
            <Area type="monotone" dataKey="users" stroke="#9b72f0" fill="url(#gUsers)" strokeWidth={2} name="New Users" />
            <Area type="monotone" dataKey="messages" stroke="#10b981" fill="url(#gMsgs)" strokeWidth={2} name="Messages" />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Recent signups */}
      <div style={{
        background: "#1a1630",
        border: "1px solid rgba(155,114,240,0.12)",
        borderRadius: 16,
        padding: "20px 24px",
      }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
          <h3 style={{ fontFamily: "Syne, sans-serif", color: "#fff", fontSize: 15, fontWeight: 700, margin: 0 }}>
            👤 Recent Users
          </h3>
          <button
            onClick={() => navigate("/admin/users")}
            style={{
              background: "rgba(155,114,240,0.1)", border: "1px solid rgba(155,114,240,0.2)",
              borderRadius: 8, color: "#9b72f0", cursor: "pointer",
              padding: "6px 12px", fontSize: 12, fontWeight: 600,
            }}
          >
            View All →
          </button>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
          {recentUsers.length === 0 && (
            <div style={{ color: "rgba(255,255,255,0.3)", fontSize: 13, padding: "20px 0", textAlign: "center" }}>
              No users yet
            </div>
          )}
          {recentUsers.map(u => (
            <div key={u.user_id} style={{
              display: "flex",
              alignItems: "center",
              gap: 12,
              padding: "10px 12px",
              borderRadius: 10,
              transition: "background 0.15s",
              cursor: "pointer",
            }}
              onMouseEnter={e => e.currentTarget.style.background = "rgba(255,255,255,0.04)"}
              onMouseLeave={e => e.currentTarget.style.background = "transparent"}
            >
              {/* Avatar */}
              <div style={{
                width: 36, height: 36, borderRadius: "50%",
                background: "linear-gradient(135deg, #9b72f0, #7c3aed)",
                display: "flex", alignItems: "center", justifyContent: "center",
                color: "#fff", fontSize: 13, fontWeight: 700, flexShrink: 0,
              }}>
                {u.username?.[0]?.toUpperCase()}
              </div>

              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 13, fontWeight: 600, color: "#fff", display: "flex", alignItems: "center", gap: 6 }}>
                  {u.username}
                  {u.is_verified && <span style={{ color: "#10b981", fontSize: 11 }}>✓</span>}
                </div>
                <div style={{ fontSize: 11, color: "rgba(255,255,255,0.35)" }}>{u.email}</div>
              </div>

              {/* Role badge */}
              <RoleBadge role={u.role} />

              {/* Online dot */}
              {u.is_online && (
                <span style={{
                  width: 8, height: 8, borderRadius: "50%",
                  background: "#22c55e",
                  boxShadow: "0 0 6px #22c55e",
                  flexShrink: 0,
                }} />
              )}

              {/* Verify button */}
              {!u.is_verified && (
                <button
                  onClick={() => handleVerify(u.user_id)}
                  disabled={verifying === u.user_id}
                  style={{
                    background: "rgba(16,185,129,0.1)",
                    border: "1px solid rgba(16,185,129,0.2)",
                    borderRadius: 7,
                    color: "#10b981",
                    cursor: "pointer",
                    padding: "4px 10px",
                    fontSize: 11,
                    fontWeight: 600,
                    flexShrink: 0,
                  }}
                >
                  {verifying === u.user_id ? "..." : "Verify"}
                </button>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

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
      padding: "3px 8px", borderRadius: 999,
      background: s.bg, color: s.color,
      fontSize: 10, fontWeight: 700,
      textTransform: "uppercase", letterSpacing: "0.06em",
      flexShrink: 0,
    }}>
      {s.label}
    </span>
  );
};

export default AdminDashboard;