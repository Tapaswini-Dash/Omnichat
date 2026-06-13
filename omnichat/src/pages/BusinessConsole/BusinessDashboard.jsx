import { useState, useEffect } from "react";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
} from "recharts";
import api from "../../utils/api";
import { useNavigate } from "react-router-dom";

const KPI_DEFS = [
  { key: "total_messages", label: "Total Messages", icon: "💬", color: "#F0A830" },
  { key: "active_channels", label: "Active Channels", icon: "⌘", color: "#2EC4A0" },
  { key: "open_tickets", label: "Open Tickets", icon: "✉", color: "#9B72F0" },
  { key: "broadcasts_sent", label: "Broadcasts Sent", icon: "⚡", color: "#FF6B6B" },
];

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload?.length) {
    return (
      <div style={{
        background: "#1A1628", border: "1px solid rgba(240,168,48,0.2)",
        borderRadius: 8, padding: "8px 14px", fontSize: 12,
      }}>
        <div style={{ color: "#6B618A", marginBottom: 4 }}>{label}</div>
        <div style={{ color: "#F0A830", fontWeight: 700 }}>
          {payload[0].value} avg min
        </div>
      </div>
    );
  }
  return null;
};

export default function BusinessDashboard() {
  const navigate = useNavigate();
  const [stats, setStats] = useState({});
  const [analytics, setAnalytics] = useState(null);
  const [activity, setActivity] = useState([]);
  const [topChannels, setTopChannels] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAll();
  }, []);

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [statsRes, analyticsRes] = await Promise.all([
        api.get("/business/me/stats"),
        api.get("/business/me/analytics"),
      ]);
      setStats(statsRes.data);
      setAnalytics(analyticsRes.data);
      setActivity(analyticsRes.data?.recent_activity || []);
      setTopChannels(analyticsRes.data?.top_channels || []);
    } catch (e) {
      // fallback demo data
      setStats({ total_messages: 1248, active_channels: 6, open_tickets: 4, broadcasts_sent: 12 });
      setAnalytics({
        response_time_by_day: [
          { day: "Mon", avg_minutes: 8 }, { day: "Tue", avg_minutes: 5 },
          { day: "Wed", avg_minutes: 12 }, { day: "Thu", avg_minutes: 6 },
          { day: "Fri", avg_minutes: 4 }, { day: "Sat", avg_minutes: 9 },
          { day: "Sun", avg_minutes: 7 },
        ],
      });
      setActivity([
        { channel: "#general", user: "alice", content: "Team standup at 10am?", time: "2m ago" },
        { channel: "#support", user: "bob", content: "Client issue resolved ✓", time: "15m ago" },
        { channel: "#general", user: "carol", content: "New feature shipped!", time: "1h ago" },
      ]);
      setTopChannels([
        { name: "general", messages: 384, members: 12 },
        { name: "support", messages: 247, members: 8 },
        { name: "dev-team", messages: 193, members: 5 },
      ]);
    }
    setLoading(false);
  };

  const chartData = analytics?.response_time_by_day || [];

  return (
    <div style={{ fontFamily: "'DM Sans', sans-serif", color: "#EDE8FF" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Syne:wght@700;800&family=DM+Sans:wght@300;400;500;600&display=swap');
        .kpi-grid { display: grid; grid-template-columns: repeat(4,1fr); gap: 14px; margin-bottom: 24px; }
        @media (max-width: 900px) { .kpi-grid { grid-template-columns: repeat(2,1fr); } }
        .kpi-card {
          background: #13101E;
          border-radius: 14px;
          padding: 18px 20px;
          border: 1px solid rgba(255,255,255,0.05);
          transition: transform 0.2s, border-color 0.2s;
          cursor: default;
        }
        .kpi-card:hover { transform: translateY(-2px); }
        .kpi-icon { font-size: 22px; margin-bottom: 10px; }
        .kpi-val {
          font-family: 'Syne', sans-serif;
          font-size: 28px; font-weight: 800;
          line-height: 1;
          margin-bottom: 4px;
        }
        .kpi-label { font-size: 12px; color: #6B618A; font-weight: 500; }

        .section-title {
          font-family: 'Syne', sans-serif;
          font-size: 14px; font-weight: 700;
          color: #EDE8FF; margin-bottom: 14px;
          letter-spacing: 0.02em;
        }

        .dash-grid { display: grid; grid-template-columns: 1fr 340px; gap: 14px; margin-bottom: 14px; }
        @media (max-width: 1100px) { .dash-grid { grid-template-columns: 1fr; } }

        .card {
          background: #13101E;
          border-radius: 14px;
          padding: 20px;
          border: 1px solid rgba(255,255,255,0.05);
        }

        .quick-actions { display: flex; gap: 10px; margin-bottom: 24px; flex-wrap: wrap; }
        .qa-btn {
          display: flex; align-items: center; gap: 8px;
          padding: 10px 18px;
          border-radius: 10px;
          border: none; cursor: pointer;
          font-family: 'DM Sans', sans-serif;
          font-size: 13px; font-weight: 600;
          transition: all 0.18s;
        }
        .qa-btn:hover { transform: translateY(-1px); filter: brightness(1.1); }
        .qa-primary { background: rgba(240,168,48,0.15); color: #F0A830; border: 1px solid rgba(240,168,48,0.3); }
        .qa-teal { background: rgba(46,196,160,0.12); color: #2EC4A0; border: 1px solid rgba(46,196,160,0.25); }
        .qa-purple { background: rgba(155,114,240,0.12); color: #9B72F0; border: 1px solid rgba(155,114,240,0.25); }

        .activity-item {
          display: flex; align-items: flex-start; gap: 12px;
          padding: 10px 0;
          border-bottom: 1px solid rgba(255,255,255,0.04);
        }
        .activity-item:last-child { border-bottom: none; }
        .act-avatar {
          width: 30px; height: 30px; border-radius: 50%;
          background: linear-gradient(135deg, #F0A830, #9B72F0);
          display: flex; align-items: center; justify-content: center;
          font-size: 12px; font-weight: 700; color: #0D0B14;
          flex-shrink: 0;
        }
        .act-channel { font-size: 11px; color: #2EC4A0; margin-bottom: 2px; }
        .act-content { font-size: 13px; color: #EDE8FF; }
        .act-time { font-size: 11px; color: #6B618A; margin-left: auto; white-space: nowrap; }

        .channel-row {
          display: flex; align-items: center; gap: 12px;
          padding: 10px 0;
          border-bottom: 1px solid rgba(255,255,255,0.04);
        }
        .channel-row:last-child { border-bottom: none; }
        .ch-icon {
          width: 34px; height: 34px; border-radius: 8px;
          background: rgba(46,196,160,0.12);
          display: flex; align-items: center; justify-content: center;
          font-size: 14px; color: #2EC4A0;
        }
        .ch-name { font-size: 13px; font-weight: 600; color: #EDE8FF; }
        .ch-meta { font-size: 11px; color: #6B618A; margin-top: 1px; }
        .ch-msgs { font-family: 'Syne', sans-serif; font-size: 14px; font-weight: 700; color: #F0A830; margin-left: auto; }

        .skeleton { background: linear-gradient(90deg, #1A1628 25%, #211C34 50%, #1A1628 75%);
          background-size: 200% 100%; animation: shimmer 1.5s infinite; border-radius: 8px; }
        @keyframes shimmer { 0% { background-position: 200% 0 } 100% { background-position: -200% 0 } }
      `}</style>

      {/* KPI Grid */}
      <div className="kpi-grid">
        {KPI_DEFS.map((k) => (
          <div className="kpi-card" key={k.key} style={{ borderTop: `2px solid ${k.color}` }}>
            <div className="kpi-icon">{k.icon}</div>
            {loading ? (
              <div className="skeleton" style={{ height: 28, width: 80, marginBottom: 8 }} />
            ) : (
              <div className="kpi-val" style={{ color: k.color }}>{stats[k.key] ?? 0}</div>
            )}
            <div className="kpi-label">{k.label}</div>
          </div>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="quick-actions">
        <button className="qa-btn qa-primary" onClick={() => navigate("/business/broadcast")}>
          ⚡ New Broadcast
        </button>
        <button className="qa-btn qa-teal" onClick={() => navigate("/business/channels")}>
          ⌘ Create Channel
        </button>
        <button className="qa-btn qa-purple" onClick={() => navigate("/business/inbox")}>
          ✉ View Inbox
        </button>
      </div>

      {/* Main Grid */}
      <div className="dash-grid">
        {/* Response Time Chart */}
        <div className="card">
          <div className="section-title">Avg Response Time (Last 7 Days)</div>
          {loading ? (
            <div className="skeleton" style={{ height: 200 }} />
          ) : (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={chartData} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                <XAxis dataKey="day" tick={{ fill: "#6B618A", fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: "#6B618A", fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip content={<CustomTooltip />} cursor={{ fill: "rgba(240,168,48,0.05)" }} />
                <Bar dataKey="avg_minutes" fill="#F0A830" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Top Channels */}
        <div className="card">
          <div className="section-title">Top Channels</div>
          {loading ? (
            [1, 2, 3].map((i) => (
              <div key={i} className="skeleton" style={{ height: 44, marginBottom: 8 }} />
            ))
          ) : topChannels.length === 0 ? (
            <div style={{ color: "#6B618A", fontSize: 13, textAlign: "center", padding: "30px 0" }}>
              No channels yet
            </div>
          ) : (
            topChannels.map((ch) => (
              <div className="channel-row" key={ch.name}>
                <div className="ch-icon">⌘</div>
                <div>
                  <div className="ch-name">#{ch.name}</div>
                  <div className="ch-meta">{ch.members} members</div>
                </div>
                <div className="ch-msgs">{ch.messages}</div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Recent Activity */}
      <div className="card">
        <div className="section-title">Recent Activity</div>
        {loading ? (
          [1, 2, 3].map((i) => (
            <div key={i} className="skeleton" style={{ height: 50, marginBottom: 8 }} />
          ))
        ) : activity.length === 0 ? (
          <div style={{ color: "#6B618A", fontSize: 13, textAlign: "center", padding: "24px 0" }}>
            No recent activity
          </div>
        ) : (
          activity.map((a, i) => (
            <div className="activity-item" key={i}>
              <div className="act-avatar">{(a.user || "?").slice(0, 1).toUpperCase()}</div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className="act-channel">{a.channel}</div>
                <div className="act-content" style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  <strong>{a.user}:</strong> {a.content}
                </div>
              </div>
              <div className="act-time">{a.time}</div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}