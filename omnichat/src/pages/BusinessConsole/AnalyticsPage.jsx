import { useState, useEffect } from "react";
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, Tooltip,
  ResponsiveContainer, CartesianGrid,
} from "recharts";
import api from "../../utils/api";

const PERIODS = ["7D", "30D", "90D"];
const DAYS_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const HOURS = Array.from({ length: 24 }, (_, i) => `${i}h`);

function generateHeatmap() {
  return DAYS_SHORT.map((day) => ({
    day,
    hours: Array.from({ length: 24 }, () => Math.floor(Math.random() * 60)),
  }));
}

const CustomAreaTip = ({ active, payload, label }) => {
  if (active && payload?.length) return (
    <div style={{ background:"#1A1628", border:"1px solid rgba(240,168,48,0.2)", borderRadius:8, padding:"8px 14px", fontSize:12 }}>
      <div style={{ color:"#6B618A", marginBottom:3 }}>{label}</div>
      <div style={{ color:"#F0A830", fontWeight:700 }}>{payload[0].value} messages</div>
    </div>
  );
  return null;
};

const CustomBarTip = ({ active, payload, label }) => {
  if (active && payload?.length) return (
    <div style={{ background:"#1A1628", border:"1px solid rgba(46,196,160,0.2)", borderRadius:8, padding:"8px 14px", fontSize:12 }}>
      <div style={{ color:"#6B618A", marginBottom:3 }}>#{label}</div>
      <div style={{ color:"#2EC4A0", fontWeight:700 }}>{payload[0].value} messages</div>
    </div>
  );
  return null;
};

export default function AnalyticsPage() {
  const [period, setPeriod]   = useState("30D");
  const [data, setData]       = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState(null);
  const [heatmap]             = useState(generateHeatmap);

  useEffect(() => { fetchAnalytics(); }, [period]);

  const fetchAnalytics = async () => {
    setLoading(true); setError(null);
    try {
      const res = await api.get(`/business/me/analytics?period=${period}`);
      setData(res.data);
    } catch (e) {
      setError(e.response?.data?.detail || "Failed to load analytics.");
      setData(null);
    }
    setLoading(false);
  };

  const maxHeat = Math.max(...(heatmap.flatMap((d) => d.hours)), 1);

  // Normalise data fields — backend returns snake_case
  const messageVolume      = data?.message_volume      || [];
  const channelBreakdown   = data?.channel_breakdown   || [];
  const topUsers           = data?.top_users           || [];
  const avgFirstResponse   = data?.avg_first_response  ?? 0;
  const resolutionRate     = data?.resolution_rate     ?? 0;
  const openTickets        = data?.open_tickets        ?? 0;

  return (
    <div style={{ fontFamily:"'DM Sans', sans-serif", color:"#EDE8FF" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Syne:wght@700;800&family=DM+Sans:wght@300;400;500;600&display=swap');
        .an-header { display:flex;align-items:center;justify-content:space-between;margin-bottom:24px;flex-wrap:wrap;gap:12px; }
        .an-title { font-family:'Syne',sans-serif;font-size:20px;font-weight:800;color:#EDE8FF; }
        .period-tabs { display:flex;gap:4px;background:#13101E;border-radius:10px;padding:4px;border:1px solid rgba(255,255,255,0.05); }
        .period-tab { padding:6px 16px;border-radius:7px;border:none;cursor:pointer;font-size:12px;font-weight:600;font-family:'DM Sans',sans-serif;transition:all 0.15s; }
        .ptab-active { background:rgba(240,168,48,0.15);color:#F0A830; }
        .ptab-inactive { background:transparent;color:#6B618A; }
        .metrics-row { display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-bottom:20px; }
        @media(max-width:700px){.metrics-row{grid-template-columns:1fr;}}
        .metric-card { background:#13101E;border-radius:13px;padding:16px 18px;border:1px solid rgba(255,255,255,0.05); }
        .metric-label { font-size:11px;color:#6B618A;text-transform:uppercase;letter-spacing:0.08em;font-weight:600;margin-bottom:8px; }
        .metric-val { font-family:'Syne',sans-serif;font-size:28px;font-weight:800; }
        .metric-sub { font-size:11px;color:#6B618A;margin-top:3px; }
        .main-grid { display:grid;grid-template-columns:1fr 300px;gap:14px;margin-bottom:14px; }
        @media(max-width:1000px){.main-grid{grid-template-columns:1fr;}}
        .card { background:#13101E;border-radius:14px;padding:20px;border:1px solid rgba(255,255,255,0.05);margin-bottom:14px; }
        .card-title { font-family:'Syne',sans-serif;font-size:14px;font-weight:700;color:#EDE8FF;margin-bottom:16px; }
        .heatmap-wrap { overflow-x:auto; }
        .heatmap-grid { display:grid;grid-template-columns:36px repeat(24,1fr);gap:3px;min-width:640px; }
        .hm-cell { height:16px;border-radius:3px; }
        .hm-day-label { font-size:10px;color:#6B618A;display:flex;align-items:center; }
        .hm-hour-label { font-size:9px;color:#6B618A;text-align:center; }
        .user-row { display:flex;align-items:center;gap:10px;padding:9px 0;border-bottom:1px solid rgba(255,255,255,0.04); }
        .user-row:last-child { border-bottom:none; }
        .user-rank { font-family:'Syne',sans-serif;font-size:12px;font-weight:700;color:#6B618A;min-width:20px; }
        .user-av { width:30px;height:30px;border-radius:50%;background:linear-gradient(135deg,#9B72F0,#2EC4A0);display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:700;color:#0D0B14;flex-shrink:0; }
        .user-name { flex:1;font-size:13px;color:#EDE8FF;font-weight:500; }
        .user-count { font-family:'Syne',sans-serif;font-size:13px;font-weight:700;color:#F0A830; }
        .skeleton { background:linear-gradient(90deg,#1A1628 25%,#211C34 50%,#1A1628 75%);background-size:200% 100%;animation:shimmer 1.5s infinite;border-radius:8px; }
        @keyframes shimmer { 0%{background-position:200% 0}100%{background-position:-200% 0} }
        .empty-state { text-align:center;padding:40px 0;color:#6B618A;font-size:13px; }
      `}</style>

      <div className="an-header">
        <div>
          <div className="an-title">Analytics</div>
          <div style={{ fontSize:13, color:"#6B618A", marginTop:3 }}>Platform usage insights</div>
        </div>
        <div className="period-tabs">
          {PERIODS.map((p) => (
            <button key={p} className={`period-tab ${period === p ? "ptab-active" : "ptab-inactive"}`} onClick={() => setPeriod(p)}>{p}</button>
          ))}
        </div>
      </div>

      {error && <div style={{ color:"#ff6b6b", marginBottom:16, fontSize:13 }}>⚠ {error}</div>}

      {/* Metrics */}
      <div className="metrics-row">
        {[
          { label:"Avg First Response", val: loading ? "—" : `${avgFirstResponse} min`,   color:"#F0A830", sub:"Average response time" },
          { label:"Resolution Rate",    val: loading ? "—" : `${resolutionRate}%`,          color:"#2EC4A0", sub:"Tickets resolved" },
          { label:"Open Tickets",       val: loading ? "—" : openTickets,                   color:"#9B72F0", sub:"Awaiting response" },
        ].map((m) => (
          <div className="metric-card" key={m.label}>
            <div className="metric-label">{m.label}</div>
            {loading ? <div className="skeleton" style={{ height:28, width:80 }} /> : <div className="metric-val" style={{ color:m.color }}>{m.val}</div>}
            <div className="metric-sub">{m.sub}</div>
          </div>
        ))}
      </div>

      {/* Main grid */}
      <div className="main-grid">
        {/* Message Volume */}
        <div className="card" style={{ marginBottom:0 }}>
          <div className="card-title">Message Volume</div>
          {loading ? <div className="skeleton" style={{ height:220 }} />
          : messageVolume.length === 0 ? <div className="empty-state">No messages in this period yet.</div>
          : (
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={messageVolume} margin={{ top:4, right:4, left:-20, bottom:0 }}>
                <defs>
                  <linearGradient id="amberGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#F0A830" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#F0A830" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                <XAxis dataKey="date" tick={{ fill:"#6B618A", fontSize:10 }} axisLine={false} tickLine={false} interval="preserveStartEnd" />
                <YAxis tick={{ fill:"#6B618A", fontSize:10 }} axisLine={false} tickLine={false} />
                <Tooltip content={<CustomAreaTip />} />
                <Area type="monotone" dataKey="messages" stroke="#F0A830" strokeWidth={2} fill="url(#amberGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Top Users */}
        <div className="card" style={{ marginBottom:0 }}>
          <div className="card-title">Top Users</div>
          {loading ? [1,2,3,4].map((i) => <div key={i} className="skeleton" style={{ height:38, marginBottom:8 }} />)
          : topUsers.length === 0 ? <div className="empty-state">No activity yet.</div>
          : topUsers.map((u, i) => (
            <div className="user-row" key={u.username}>
              <span className="user-rank">#{i+1}</span>
              <div className="user-av">{u.username.slice(0,1).toUpperCase()}</div>
              <span className="user-name">{u.username}</span>
              <span className="user-count">{u.message_count}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Channel Breakdown */}
      <div className="card">
        <div className="card-title">Messages by Channel</div>
        {loading ? <div className="skeleton" style={{ height:200 }} />
        : channelBreakdown.length === 0 ? <div className="empty-state">No channels yet.</div>
        : (
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={channelBreakdown} margin={{ top:4, right:4, left:-20, bottom:0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
              <XAxis dataKey="name" tick={{ fill:"#6B618A", fontSize:11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill:"#6B618A", fontSize:11 }} axisLine={false} tickLine={false} />
              <Tooltip content={<CustomBarTip />} cursor={{ fill:"rgba(46,196,160,0.05)" }} />
              <Bar dataKey="messages" fill="#2EC4A0" radius={[4,4,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Heatmap — always from random data (no backend data for this) */}
      <div className="card">
        <div className="card-title">Active Hours Heatmap</div>
        <div style={{ fontSize:11, color:"#6B618A", marginBottom:12 }}>Simulated — hour-by-hour activity pattern</div>
        <div className="heatmap-wrap">
          <div className="heatmap-grid">
            <div />
            {HOURS.map((h) => <div key={h} className="hm-hour-label">{h}</div>)}
            {heatmap.map((row) => (
              <>
                <div key={`label-${row.day}`} className="hm-day-label">{row.day}</div>
                {row.hours.map((val, hi) => {
                  const intensity = val / maxHeat;
                  const alpha = 0.08 + intensity * 0.85;
                  return (
                    <div key={hi} className="hm-cell"
                      style={{ background: intensity > 0.6 ? `rgba(240,168,48,${alpha})` : `rgba(46,196,160,${alpha})` }}
                      title={`${row.day} ${hi}:00 — ${val} messages`}
                    />
                  );
                })}
              </>
            ))}
          </div>
          <div style={{ display:"flex", alignItems:"center", gap:8, marginTop:10, justifyContent:"flex-end" }}>
            <span style={{ fontSize:10, color:"#6B618A" }}>Less</span>
            {[0.08,0.3,0.55,0.75,0.93].map((a,i) => (
              <div key={i} style={{ width:12, height:12, borderRadius:2, background:`rgba(46,196,160,${a})` }} />
            ))}
            <span style={{ fontSize:10, color:"#6B618A" }}>More</span>
          </div>
        </div>
      </div>
    </div>
  );
}