import { useState, useEffect } from "react";
import api from "../../utils/api";

function fmt(iso) {
  if (!iso) return "";
  try {
    const d = new Date(iso);
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
      + " · " + d.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });
  } catch { return ""; }
}

export default function BroadcastPage() {
  const [broadcasts, setBroadcasts] = useState([]);
  const [loading, setLoading]       = useState(true);
  const [error, setError]           = useState(null);
  const [showCompose, setShowCompose] = useState(false);
  const [form, setForm]             = useState({ title: "", content: "" });
  const [sending, setSending]       = useState(false);
  const [sendError, setSendError]   = useState(null);
  const [preview, setPreview]       = useState(false);

  useEffect(() => { fetchBroadcasts(); }, []);

  const fetchBroadcasts = async () => {
    setLoading(true); setError(null);
    try {
      const res = await api.get("/business/me/broadcasts");
      setBroadcasts(res.data || []);
    } catch (e) {
      setError(e.response?.data?.detail || "Failed to load broadcasts.");
    }
    setLoading(false);
  };

  const sendBroadcast = async () => {
    if (!form.title.trim() || !form.content.trim() || sending) return;
    setSending(true); setSendError(null);
    try {
      // JSON body — backend now accepts { title, content }
      const res = await api.post("/business/me/broadcasts", {
        title:   form.title.trim(),
        content: form.content.trim(),
      });
      setBroadcasts((prev) => [res.data, ...prev]);
      setForm({ title: "", content: "" });
      setShowCompose(false);
      setPreview(false);
    } catch (e) {
      setSendError(e.response?.data?.detail || "Failed to send broadcast.");
    }
    setSending(false);
  };

  return (
    <div style={{ fontFamily: "'DM Sans', sans-serif", color: "#EDE8FF" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Syne:wght@700;800&family=DM+Sans:wght@300;400;500;600&display=swap');

        .bc-header { display:flex;align-items:center;justify-content:space-between;margin-bottom:24px; }
        .bc-title { font-family:'Syne',sans-serif;font-size:20px;font-weight:800;color:#EDE8FF; }
        .new-bc-btn {
          display:flex;align-items:center;gap:8px;
          background:rgba(240,168,48,0.15);border:1px solid rgba(240,168,48,0.3);
          color:#F0A830;border-radius:10px;padding:10px 18px;
          cursor:pointer;font-size:13px;font-weight:600;
          font-family:'DM Sans',sans-serif;transition:all 0.15s;
        }
        .new-bc-btn:hover { background:rgba(240,168,48,0.22);transform:translateY(-1px); }

        .bc-list { display:flex;flex-direction:column;gap:12px; }
        .bc-card {
          background:#13101E;border:1px solid rgba(255,255,255,0.05);
          border-radius:14px;padding:20px 22px;
          transition:border-color 0.18s,transform 0.18s;
        }
        .bc-card:hover { border-color:rgba(240,168,48,0.18);transform:translateY(-1px); }
        .bc-card-top { display:flex;align-items:flex-start;justify-content:space-between;gap:12px;margin-bottom:10px; }
        .bc-card-title { font-family:'Syne',sans-serif;font-size:15px;font-weight:700;color:#EDE8FF; }
        .bc-card-time { font-size:11px;color:#6B618A;flex-shrink:0; }
        .bc-card-content { font-size:13px;color:#9A92B0;line-height:1.6;margin-bottom:14px; }
        .bc-stats { display:flex;align-items:center;gap:16px; }
        .bc-progress-wrap { flex:1; }
        .bc-progress-label { display:flex;justify-content:space-between;font-size:11px;color:#6B618A;margin-bottom:5px; }
        .bc-progress-bar { height:5px;background:rgba(255,255,255,0.06);border-radius:100px;overflow:hidden; }
        .bc-progress-fill { height:100%;border-radius:100px;background:linear-gradient(90deg,#F0A830,#2EC4A0);transition:width 0.6s ease; }
        .bc-read-count { font-family:'Syne',sans-serif;font-size:13px;font-weight:700;color:#F0A830;white-space:nowrap; }

        .modal-overlay {
          position:fixed;inset:0;z-index:200;
          background:rgba(0,0,0,0.65);backdrop-filter:blur(6px);
          display:flex;align-items:center;justify-content:center;padding:20px;
        }
        .compose-box {
          background:#13101E;border-radius:18px;
          border:1px solid rgba(255,255,255,0.08);
          width:560px;max-width:100%;
          display:flex;flex-direction:column;max-height:90vh;overflow:hidden;
        }
        .compose-header {
          padding:20px 24px;border-bottom:1px solid rgba(255,255,255,0.05);
          display:flex;align-items:center;justify-content:space-between;
        }
        .compose-title { font-family:'Syne',sans-serif;font-size:16px;font-weight:700;color:#EDE8FF; }
        .compose-tabs { display:flex;gap:4px; }
        .compose-tab {
          padding:5px 14px;border-radius:8px;border:none;cursor:pointer;
          font-size:12px;font-weight:600;font-family:'DM Sans',sans-serif;transition:all 0.15s;
        }
        .ctab-active { background:rgba(240,168,48,0.15);color:#F0A830; }
        .ctab-inactive { background:transparent;color:#6B618A; }
        .compose-body { padding:20px 24px;flex:1;overflow-y:auto; }
        .form-label { font-size:11px;color:#6B618A;text-transform:uppercase;letter-spacing:0.08em;margin-bottom:6px;font-weight:600; }
        .form-input {
          width:100%;background:#1A1628;border:1px solid rgba(255,255,255,0.08);
          border-radius:10px;padding:11px 14px;color:#EDE8FF;font-size:13px;
          font-family:'DM Sans',sans-serif;outline:none;transition:border-color 0.15s;box-sizing:border-box;
        }
        .form-input:focus { border-color:rgba(240,168,48,0.4); }
        .form-textarea {
          width:100%;background:#1A1628;border:1px solid rgba(255,255,255,0.08);
          border-radius:10px;padding:11px 14px;color:#EDE8FF;font-size:13px;
          font-family:'DM Sans',sans-serif;outline:none;transition:border-color 0.15s;
          box-sizing:border-box;resize:vertical;min-height:140px;line-height:1.6;
        }
        .form-textarea:focus { border-color:rgba(240,168,48,0.4); }
        .form-input::placeholder,.form-textarea::placeholder { color:#6B618A; }
        .preview-box { background:#0D0B14;border-radius:12px;border:1px solid rgba(240,168,48,0.15);padding:18px 20px; }
        .preview-label { font-size:10px;color:#F0A830;text-transform:uppercase;letter-spacing:0.1em;font-weight:700;margin-bottom:10px; }
        .preview-title { font-family:'Syne',sans-serif;font-size:16px;font-weight:700;color:#EDE8FF;margin-bottom:8px; }
        .preview-content { font-size:13px;color:#9A92B0;line-height:1.7; }
        .compose-footer {
          padding:16px 24px;border-top:1px solid rgba(255,255,255,0.05);
          display:flex;gap:10px;justify-content:flex-end;align-items:center;
        }
        .cancel-btn {
          background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.08);
          color:#6B618A;border-radius:9px;padding:10px 18px;
          cursor:pointer;font-size:13px;font-family:'DM Sans',sans-serif;
        }
        .cancel-btn:hover { color:#EDE8FF; }
        .send-btn {
          background:#F0A830;border:none;border-radius:9px;
          color:#0D0B14;font-weight:700;padding:10px 22px;
          cursor:pointer;font-size:13px;font-family:'DM Sans',sans-serif;transition:all 0.15s;
        }
        .send-btn:hover { background:#FFB940; }
        .send-btn:disabled { opacity:0.5;cursor:not-allowed; }
        .error-msg { font-size:12px;color:#ff6b6b;margin-top:8px; }
        .skeleton { background:linear-gradient(90deg,#1A1628 25%,#211C34 50%,#1A1628 75%);background-size:200% 100%;animation:shimmer 1.5s infinite;border-radius:8px; }
        @keyframes shimmer { 0%{background-position:200% 0}100%{background-position:-200% 0} }
      `}</style>

      <div className="bc-header">
        <div>
          <div className="bc-title">Broadcasts</div>
          <div style={{ fontSize:13, color:"#6B618A", marginTop:3 }}>Send announcements to all your team members</div>
        </div>
        <button className="new-bc-btn" onClick={() => setShowCompose(true)}>⚡ New Broadcast</button>
      </div>

      {error && <div style={{ color:"#ff6b6b", marginBottom:16, fontSize:13 }}>⚠ {error}</div>}

      <div className="bc-list">
        {loading ? (
          [1,2,3].map((i) => (
            <div key={i} className="bc-card">
              <div className="skeleton" style={{ height:18, width:"45%", marginBottom:10 }} />
              <div className="skeleton" style={{ height:13, width:"80%", marginBottom:6 }} />
              <div className="skeleton" style={{ height:13, width:"60%", marginBottom:16 }} />
              <div className="skeleton" style={{ height:5, width:"100%" }} />
            </div>
          ))
        ) : broadcasts.length === 0 ? (
          <div style={{ textAlign:"center", padding:"60px 0", color:"#6B618A" }}>
            <div style={{ fontSize:40, marginBottom:12 }}>⚡</div>
            <div style={{ fontSize:14 }}>No broadcasts yet. Send your first one!</div>
          </div>
        ) : (
          broadcasts.map((b) => {
            const pct = b.total_members > 0 ? Math.round((b.read_count / b.total_members) * 100) : 0;
            return (
              <div className="bc-card" key={b.broadcast_id}>
                <div className="bc-card-top">
                  <div className="bc-card-title">{b.title}</div>
                  <div className="bc-card-time">{fmt(b.sent_at)}</div>
                </div>
                <div className="bc-card-content">{b.content}</div>
                <div className="bc-stats">
                  <div className="bc-progress-wrap">
                    <div className="bc-progress-label">
                      <span>Read by members</span><span>{pct}%</span>
                    </div>
                    <div className="bc-progress-bar">
                      <div className="bc-progress-fill" style={{ width:`${pct}%` }} />
                    </div>
                  </div>
                  <div className="bc-read-count">{b.read_count}/{b.total_members}</div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {showCompose && (
        <div className="modal-overlay" onClick={(e) => { if (e.target === e.currentTarget) { setShowCompose(false); setPreview(false); setSendError(null); }}}>
          <div className="compose-box">
            <div className="compose-header">
              <span className="compose-title">New Broadcast</span>
              <div className="compose-tabs">
                <button className={`compose-tab ${!preview ? "ctab-active" : "ctab-inactive"}`} onClick={() => setPreview(false)}>Write</button>
                <button className={`compose-tab ${preview ? "ctab-active" : "ctab-inactive"}`} onClick={() => setPreview(true)}>Preview</button>
              </div>
            </div>
            <div className="compose-body">
              {!preview ? (
                <>
                  <div style={{ marginBottom:14 }}>
                    <div className="form-label">Title</div>
                    <input className="form-input" placeholder="e.g. Company Update — April 2026" value={form.title} onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))} />
                  </div>
                  <div style={{ marginBottom:16 }}>
                    <div className="form-label">Message</div>
                    <textarea className="form-textarea" placeholder="Write your announcement here..." value={form.content} onChange={(e) => setForm((p) => ({ ...p, content: e.target.value }))} />
                  </div>
                  {sendError && <div className="error-msg">⚠ {sendError}</div>}
                </>
              ) : (
                <div className="preview-box">
                  <div className="preview-label">📣 Broadcast Preview</div>
                  <div className="preview-title">{form.title || "Untitled Broadcast"}</div>
                  <div className="preview-content">{form.content || "No content yet..."}</div>
                </div>
              )}
            </div>
            <div className="compose-footer">
              <button className="cancel-btn" onClick={() => { setShowCompose(false); setPreview(false); setSendError(null); }}>Cancel</button>
              <button className="send-btn" onClick={sendBroadcast} disabled={!form.title.trim() || !form.content.trim() || sending}>
                {sending ? "Sending..." : "⚡ Send Broadcast"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}