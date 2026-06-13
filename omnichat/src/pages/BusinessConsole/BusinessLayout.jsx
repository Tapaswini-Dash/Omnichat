import { useState, useEffect } from "react";
import { Outlet, NavLink, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import api from "../../utils/api";

const NAV_GROUPS = [
  {
    label: "Overview",
    items: [{ to: "/business", label: "Dashboard", icon: "⬡", end: true }],
  },
  {
    label: "Communication",
    items: [
      { to: "/business/inbox", label: "Inbox", icon: "✉" },
      { to: "/business/channels", label: "Channels", icon: "⌘" },
      { to: "/business/broadcast", label: "Broadcast", icon: "⚡" },
    ],
  },
  {
    label: "Insights",
    items: [{ to: "/business/analytics", label: "Analytics", icon: "◈" }],
  },
  {
    label: "Team",
    items: [{ to: "/business/team", label: "Team Members", icon: "◎" }],
  },
  {
    label: "Account",
    items: [{ to: "/business/profile", label: "Business Profile", icon: "◇" }],
  },
];

export default function BusinessLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [business, setBusiness] = useState(null);
  const [stats, setStats] = useState({ messages_today: 0, open_tickets: 0 });
  const [notifications, setNotifications] = useState(0);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  useEffect(() => {
    if (!user) { navigate("/auth"); return; }
    if (user.role !== "business") { navigate("/chat"); return; }
    fetchBusiness();
  }, [user]);

  const fetchBusiness = async () => {
    try {
      const [bizRes, statsRes] = await Promise.all([
        api.get("/business/me"),
        api.get("/business/me/stats"),
      ]);
      setBusiness(bizRes.data);
      setStats({
        messages_today: statsRes.data.messages_today ?? 0,
        open_tickets: statsRes.data.open_tickets ?? 0,
      });
    } catch {}
  };

  const handleLogout = () => { logout(); navigate("/auth"); };

  const pageTitle = (() => {
    const path = location.pathname.split("/").pop();
    const map = {
      business: "Dashboard", inbox: "Inbox", channels: "Channels",
      broadcast: "Broadcast", analytics: "Analytics", team: "Team Members", profile: "Business Profile",
    };
    return map[path] || "Dashboard";
  })();

  return (
    <div style={{ display: "flex", height: "100vh", background: "#0D0B14", fontFamily: "'DM Sans', sans-serif", overflow: "hidden" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Syne:wght@400;600;700;800&family=DM+Sans:wght@300;400;500;600&display=swap');

        :root {
          --amber: #F0A830;
          --teal: #2EC4A0;
          --sidebar-bg: #0A0812;
          --sidebar-border: rgba(240,168,48,0.12);
          --surface: #13101E;
          --surface2: #1A1628;
          --text: #EDE8FF;
          --muted: #6B618A;
        }

        .biz-sidebar {
          width: 240px;
          min-width: 240px;
          background: var(--sidebar-bg);
          border-right: 1px solid var(--sidebar-border);
          display: flex;
          flex-direction: column;
          transition: width 0.3s ease, min-width 0.3s ease;
          overflow: hidden;
        }
        .biz-sidebar.collapsed { width: 64px; min-width: 64px; }

        .biz-logo-area {
          padding: 20px 16px 16px;
          border-bottom: 1px solid var(--sidebar-border);
        }
        .biz-logo-name {
          font-family: 'Syne', sans-serif;
          font-weight: 800;
          font-size: 15px;
          color: var(--text);
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .biz-console-label {
          font-size: 10px;
          color: var(--muted);
          letter-spacing: 0.1em;
          text-transform: uppercase;
          margin-top: 2px;
          white-space: nowrap;
        }
        .biz-verified-badge {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          font-size: 10px;
          padding: 3px 8px;
          border-radius: 100px;
          margin-top: 8px;
          font-weight: 600;
          letter-spacing: 0.04em;
          white-space: nowrap;
        }
        .badge-verified { background: rgba(46,196,160,0.15); color: var(--teal); border: 1px solid rgba(46,196,160,0.3); }
        .badge-pending { background: rgba(240,168,48,0.12); color: var(--amber); border: 1px solid rgba(240,168,48,0.25); }

        .biz-nav { flex: 1; padding: 12px 8px; overflow-y: auto; }
        .biz-nav::-webkit-scrollbar { width: 3px; }
        .biz-nav::-webkit-scrollbar-thumb { background: var(--sidebar-border); border-radius: 4px; }

        .nav-group-label {
          font-size: 9px;
          text-transform: uppercase;
          letter-spacing: 0.12em;
          color: var(--muted);
          padding: 8px 10px 4px;
          font-weight: 600;
          white-space: nowrap;
          overflow: hidden;
        }
        .nav-item {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 9px 10px;
          border-radius: 8px;
          color: var(--muted);
          font-size: 13.5px;
          font-weight: 500;
          text-decoration: none;
          transition: all 0.15s;
          margin-bottom: 1px;
          white-space: nowrap;
          overflow: hidden;
        }
        .nav-item:hover { background: rgba(240,168,48,0.07); color: var(--text); }
        .nav-item.active { background: rgba(240,168,48,0.12); color: var(--amber); }
        .nav-icon {
          font-size: 16px;
          min-width: 20px;
          text-align: center;
          line-height: 1;
        }

        .biz-stats-strip {
          margin: 8px;
          padding: 10px 12px;
          background: rgba(240,168,48,0.06);
          border: 1px solid var(--sidebar-border);
          border-radius: 10px;
        }
        .stat-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
          font-size: 11px;
          margin-bottom: 4px;
        }
        .stat-row:last-child { margin-bottom: 0; }
        .stat-label { color: var(--muted); white-space: nowrap; }
        .stat-val { color: var(--amber); font-weight: 700; font-family: 'Syne', sans-serif; }

        .biz-user-area {
          padding: 12px;
          border-top: 1px solid var(--sidebar-border);
          display: flex;
          align-items: center;
          gap: 10px;
        }
        .user-avatar-sm {
          width: 34px; height: 34px; min-width: 34px;
          border-radius: 50%;
          background: linear-gradient(135deg, var(--amber), #F06830);
          display: flex; align-items: center; justify-content: center;
          font-size: 13px; font-weight: 700; color: #0D0B14;
          font-family: 'Syne', sans-serif;
        }
        .user-info { overflow: hidden; flex: 1; }
        .user-name-sm {
          font-size: 12px; font-weight: 600; color: var(--text);
          white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
        }
        .user-role-sm { font-size: 10px; color: var(--teal); }
        .logout-btn {
          background: none; border: none; cursor: pointer;
          color: var(--muted); font-size: 15px; padding: 4px;
          transition: color 0.15s; flex-shrink: 0;
        }
        .logout-btn:hover { color: #ff6b6b; }

        .biz-topbar {
          height: 56px;
          background: var(--surface);
          border-bottom: 1px solid rgba(255,255,255,0.05);
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 0 24px;
          flex-shrink: 0;
        }
        .topbar-title {
          font-family: 'Syne', sans-serif;
          font-weight: 700;
          font-size: 16px;
          color: var(--text);
        }
        .topbar-right { display: flex; align-items: center; gap: 12px; }
        .notif-btn {
          position: relative; background: none; border: none;
          cursor: pointer; color: var(--muted); font-size: 18px;
          padding: 6px; transition: color 0.15s;
        }
        .notif-btn:hover { color: var(--text); }
        .notif-dot {
          position: absolute; top: 4px; right: 4px;
          width: 8px; height: 8px; border-radius: 50%;
          background: var(--amber); border: 2px solid var(--surface);
        }
        .collapse-btn {
          background: none; border: none; cursor: pointer;
          color: var(--muted); font-size: 16px; padding: 6px;
          transition: color 0.15s;
        }
        .collapse-btn:hover { color: var(--text); }

        .main-content {
          flex: 1;
          display: flex;
          flex-direction: column;
          overflow: hidden;
          background: #0D0B14;
        }
        .page-area {
          flex: 1;
          overflow-y: auto;
          padding: 24px;
        }
        .page-area::-webkit-scrollbar { width: 5px; }
        .page-area::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.06); border-radius: 4px; }
      `}</style>

      {/* Sidebar */}
      <aside className={`biz-sidebar${sidebarCollapsed ? " collapsed" : ""}`}>
        {/* Logo */}
        <div className="biz-logo-area">
          {!sidebarCollapsed ? (
            <>
              <div className="biz-logo-name">
                {business?.business_name || user?.username || "Business"}
              </div>
              <div className="biz-console-label">Business Console</div>
              <div className={`biz-verified-badge ${business?.is_verified ? "badge-verified" : "badge-pending"}`}>
                {business?.is_verified ? "✓ Verified" : "⏳ Pending Approval"}
              </div>
            </>
          ) : (
            <div style={{ textAlign: "center", fontSize: 22 }}>⬡</div>
          )}
        </div>

        {/* Nav */}
        <nav className="biz-nav">
          {NAV_GROUPS.map((group) => (
            <div key={group.label}>
              {!sidebarCollapsed && (
                <div className="nav-group-label">{group.label}</div>
              )}
              {group.items.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) => `nav-item${isActive ? " active" : ""}`}
                >
                  <span className="nav-icon">{item.icon}</span>
                  {!sidebarCollapsed && item.label}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>

        {/* Live Stats Strip */}
        {!sidebarCollapsed && (
          <div className="biz-stats-strip">
            <div className="stat-row">
              <span className="stat-label">Messages today</span>
              <span className="stat-val">{stats.messages_today}</span>
            </div>
            <div className="stat-row">
              <span className="stat-label">Open tickets</span>
              <span className="stat-val">{stats.open_tickets}</span>
            </div>
          </div>
        )}

        {/* User Area */}
        <div className="biz-user-area">
          <div className="user-avatar-sm">
            {(user?.username || "B").slice(0, 1).toUpperCase()}
          </div>
          {!sidebarCollapsed && (
            <div className="user-info">
              <div className="user-name-sm">{user?.username || "Business"}</div>
              <div className="user-role-sm">Business Owner</div>
            </div>
          )}
          <button className="logout-btn" onClick={handleLogout} title="Logout">⎋</button>
        </div>
      </aside>

      {/* Main */}
      <div className="main-content">
        {/* Topbar */}
        <div className="biz-topbar">
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <button className="collapse-btn" onClick={() => setSidebarCollapsed((p) => !p)}>
              {sidebarCollapsed ? "▶" : "◀"}
            </button>
            <span className="topbar-title">{pageTitle}</span>
          </div>
          <div className="topbar-right">
            <button className="notif-btn">
              🔔
              {notifications > 0 && <span className="notif-dot" />}
            </button>
            <div className="user-avatar-sm" style={{ width: 32, height: 32, fontSize: 12 }}>
              {(user?.username || "B").slice(0, 1).toUpperCase()}
            </div>
          </div>
        </div>

        {/* Page Content */}
        <div className="page-area">
          <Outlet />
        </div>
      </div>
    </div>
  );
}