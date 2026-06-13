import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import api from "../../utils/api";
import { useAuth } from "../../context/AuthContext";

const CATEGORIES = [
  "Technology", "E-commerce", "Healthcare", "Finance", "Education",
  "Marketing", "Legal", "Real Estate", "Hospitality", "Other",
];

export default function BusinessProfile() {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [business, setBusiness] = useState(null);
  const [form, setForm] = useState({ business_name: "", description: "", category: "", website: "" });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [logoUploading, setLogoUploading] = useState(false);
  const [showDeactivate, setShowDeactivate] = useState(false);
  const [deactivateInput, setDeactivateInput] = useState("");
  const [deactivating, setDeactivating] = useState(false);
  const [deactivateError, setDeactivateError] = useState("");
  const fileRef = useRef(null);

  useEffect(() => { fetchBusiness(); }, []);

  const fetchBusiness = async () => {
    setLoading(true);
    try {
      const res = await api.get("/business/me");
      setBusiness(res.data);
      setForm({
        business_name: res.data.business_name || "",
        description:   res.data.description   || "",
        category:      res.data.category      || "",
        website:       res.data.website        || "",
      });
    } catch (e) {
      setSaveError("Failed to load business profile.");
    }
    setLoading(false);
  };

  const saveProfile = async () => {
    if (saving) return;
    setSaving(true);
    setSaveError("");
    try {
      await api.patch("/business/me", form);
      setBusiness(prev => ({ ...prev, ...form }));
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } catch (e) {
      setSaveError(e?.response?.data?.detail || "Failed to save. Please try again.");
    }
    setSaving(false);
  };

  const uploadLogo = async (file) => {
    if (!file) return;
    setLogoUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await api.post("/upload", fd);
      await api.patch("/business/me", { logo: res.data.file_url });
      setBusiness(prev => ({ ...prev, logo: res.data.file_url }));
    } catch {
      // silently ignore logo upload failures — non-critical
    }
    setLogoUploading(false);
  };

  const deactivateBusiness = async () => {
    if (deactivateInput !== "DELETE" || deactivating) return;
    setDeactivating(true);
    setDeactivateError("");
    try {
      await api.delete("/business/me");
      logout();
      navigate("/auth");
    } catch (e) {
      setDeactivateError(e?.response?.data?.detail || "Failed to deactivate. Please try again.");
      setDeactivating(false);
    }
  };

  const initials = (form.business_name || "B")
    .split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase();

  return (
    <div style={{ fontFamily: "'DM Sans', sans-serif", color: "#EDE8FF", maxWidth: 640 }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Syne:wght@700;800&family=DM+Sans:wght@300;400;500;600&display=swap');
        .bp-title { font-family:'Syne',sans-serif;font-size:20px;font-weight:800;color:#EDE8FF;margin-bottom:6px; }
        .bp-sub { font-size:13px;color:#6B618A;margin-bottom:28px; }
        .verif-banner { border-radius:12px;padding:14px 18px;display:flex;align-items:center;gap:12px;margin-bottom:24px;font-size:13px; }
        .verif-verified { background:rgba(46,196,160,0.1);border:1px solid rgba(46,196,160,0.25);color:#2EC4A0; }
        .verif-pending  { background:rgba(240,168,48,0.08);border:1px solid rgba(240,168,48,0.2);color:#F0A830; }
        .verif-icon { font-size:20px; }
        .verif-text { flex:1; }
        .verif-title { font-weight:700;margin-bottom:2px; }
        .verif-desc { font-size:11px;opacity:0.8; }
        .card { background:#13101E;border-radius:14px;padding:22px 24px;border:1px solid rgba(255,255,255,0.05);margin-bottom:16px; }
        .card-section-title { font-family:'Syne',sans-serif;font-size:14px;font-weight:700;color:#EDE8FF;margin-bottom:18px; }
        .logo-area { display:flex;align-items:center;gap:18px;margin-bottom:22px; }
        .logo-preview { width:68px;height:68px;border-radius:14px;background:linear-gradient(135deg,#F0A830,#9B72F0);display:flex;align-items:center;justify-content:center;font-family:'Syne',sans-serif;font-size:22px;font-weight:800;color:#0D0B14;overflow:hidden;flex-shrink:0; }
        .logo-upload-btn { background:rgba(240,168,48,0.1);border:1px solid rgba(240,168,48,0.25);color:#F0A830;border-radius:9px;padding:8px 16px;cursor:pointer;font-size:12px;font-weight:600;font-family:'DM Sans',sans-serif;transition:all 0.15s; }
        .logo-upload-btn:hover { background:rgba(240,168,48,0.18); }
        .logo-hint { font-size:11px;color:#6B618A;margin-top:4px; }
        .form-row { margin-bottom:16px; }
        .form-label { font-size:11px;color:#6B618A;text-transform:uppercase;letter-spacing:0.08em;font-weight:600;margin-bottom:6px; }
        .form-input { width:100%;background:#1A1628;border:1px solid rgba(255,255,255,0.08);border-radius:10px;padding:11px 14px;color:#EDE8FF;font-size:13px;font-family:'DM Sans',sans-serif;outline:none;transition:border-color 0.15s;box-sizing:border-box; }
        .form-input:focus { border-color:rgba(240,168,48,0.4); }
        .form-input::placeholder { color:#6B618A; }
        .form-select { width:100%;background:#1A1628;border:1px solid rgba(255,255,255,0.08);border-radius:10px;padding:11px 14px;color:#EDE8FF;font-size:13px;font-family:'DM Sans',sans-serif;outline:none;cursor:pointer;box-sizing:border-box;transition:border-color 0.15s; }
        .form-select:focus { border-color:rgba(240,168,48,0.4); }
        .form-textarea { width:100%;background:#1A1628;border:1px solid rgba(255,255,255,0.08);border-radius:10px;padding:11px 14px;color:#EDE8FF;font-size:13px;font-family:'DM Sans',sans-serif;outline:none;transition:border-color 0.15s;box-sizing:border-box;resize:vertical;min-height:100px;line-height:1.6; }
        .form-textarea:focus { border-color:rgba(240,168,48,0.4); }
        .form-textarea::placeholder { color:#6B618A; }
        .save-row { display:flex;align-items:center;gap:12px;margin-top:6px;flex-wrap:wrap; }
        .save-btn { background:#F0A830;border:none;border-radius:10px;color:#0D0B14;font-weight:700;padding:11px 26px;cursor:pointer;font-size:13px;font-family:'DM Sans',sans-serif;transition:all 0.15s; }
        .save-btn:hover { background:#FFB940; }
        .save-btn:disabled { opacity:0.5;cursor:not-allowed; }
        .save-success { font-size:13px;color:#2EC4A0;display:flex;align-items:center;gap:6px; }
        .save-error { font-size:13px;color:#FF6B6B; }
        .danger-zone { background:rgba(255,107,107,0.04);border:1px solid rgba(255,107,107,0.15);border-radius:14px;padding:22px 24px;margin-bottom:16px; }
        .danger-title { font-family:'Syne',sans-serif;font-size:14px;font-weight:700;color:#FF6B6B;margin-bottom:6px; }
        .danger-desc { font-size:13px;color:#6B618A;margin-bottom:16px;line-height:1.6; }
        .deactivate-btn { background:rgba(255,107,107,0.1);border:1px solid rgba(255,107,107,0.3);color:#FF6B6B;border-radius:9px;padding:9px 18px;cursor:pointer;font-size:13px;font-weight:600;font-family:'DM Sans',sans-serif;transition:all 0.15s; }
        .deactivate-btn:hover { background:rgba(255,107,107,0.18); }
        .modal-overlay { position:fixed;inset:0;z-index:200;background:rgba(0,0,0,0.65);backdrop-filter:blur(5px);display:flex;align-items:center;justify-content:center;padding:20px; }
        .modal-box { background:#13101E;border-radius:16px;border:1px solid rgba(255,107,107,0.2);padding:26px;width:420px;max-width:100%; }
        .modal-icon { font-size:36px;text-align:center;margin-bottom:14px; }
        .modal-title { font-family:'Syne',sans-serif;font-size:16px;font-weight:700;color:#EDE8FF;margin-bottom:8px;text-align:center; }
        .modal-sub { font-size:13px;color:#6B618A;margin-bottom:20px;text-align:center;line-height:1.6; }
        .modal-label { font-size:12px;color:#FF6B6B;margin-bottom:6px;font-weight:600; }
        .modal-input { width:100%;background:#1A1628;border:1px solid rgba(255,107,107,0.3);border-radius:9px;padding:10px 14px;color:#EDE8FF;font-size:13px;font-family:'DM Sans',sans-serif;outline:none;box-sizing:border-box; }
        .modal-error { font-size:12px;color:#FF6B6B;margin-top:8px; }
        .modal-actions { display:flex;gap:10px;justify-content:flex-end;margin-top:16px; }
        .m-cancel { background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.08);color:#6B618A;border-radius:9px;padding:9px 18px;cursor:pointer;font-size:13px;font-family:'DM Sans',sans-serif; }
        .m-deactivate { background:rgba(255,107,107,0.15);border:1px solid rgba(255,107,107,0.3);color:#FF6B6B;border-radius:9px;padding:9px 20px;cursor:pointer;font-size:13px;font-weight:700;font-family:'DM Sans',sans-serif; }
        .m-deactivate:disabled { opacity:0.4;cursor:not-allowed; }
        .skeleton { background:linear-gradient(90deg,#1A1628 25%,#211C34 50%,#1A1628 75%);background-size:200% 100%;animation:shimmer 1.5s infinite;border-radius:8px; }
        @keyframes shimmer { 0%{background-position:200% 0}100%{background-position:-200% 0} }
      `}</style>

      <div className="bp-title">Business Profile</div>
      <div className="bp-sub">Manage your business identity and settings</div>

      {/* Verification Banner */}
      {!loading && business && (
        <div className={`verif-banner ${business.is_verified ? "verif-verified" : "verif-pending"}`}>
          <span className="verif-icon">{business.is_verified ? "✓" : "⏳"}</span>
          <div className="verif-text">
            <div className="verif-title">{business.is_verified ? "Verified Business" : "Pending Verification"}</div>
            <div className="verif-desc">
              {business.is_verified
                ? "Your business is verified. Members will see a verified badge."
                : "Your business is under review. Verification typically takes 1–2 business days."}
            </div>
          </div>
        </div>
      )}

      {/* Profile Form */}
      <div className="card">
        <div className="card-section-title">Business Information</div>

        {/* Logo */}
        <div className="logo-area">
          <div className="logo-preview">
            {business?.logo
              ? <img src={business.logo} alt="logo" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
              : initials}
          </div>
          <div>
            <input
              type="file" ref={fileRef} style={{ display: "none" }} accept="image/*"
              onChange={e => uploadLogo(e.target.files[0])}
            />
            <button className="logo-upload-btn" onClick={() => fileRef.current?.click()} disabled={logoUploading}>
              {logoUploading ? "Uploading…" : "Upload Logo"}
            </button>
            <div className="logo-hint">PNG or JPG, max 2MB</div>
          </div>
        </div>

        {loading ? (
          [1,2,3,4].map(i => (
            <div key={i} className="form-row">
              <div className="skeleton" style={{ height: 13, width: 80, marginBottom: 8 }} />
              <div className="skeleton" style={{ height: 42 }} />
            </div>
          ))
        ) : (
          <>
            <div className="form-row">
              <div className="form-label">Business Name</div>
              <input className="form-input" value={form.business_name}
                onChange={e => setForm(p => ({ ...p, business_name: e.target.value }))}
                placeholder="Your Business Name" />
            </div>
            <div className="form-row">
              <div className="form-label">Description</div>
              <textarea className="form-textarea" value={form.description}
                onChange={e => setForm(p => ({ ...p, description: e.target.value }))}
                placeholder="What does your business do?" />
            </div>
            <div className="form-row">
              <div className="form-label">Category</div>
              <select className="form-select" value={form.category}
                onChange={e => setForm(p => ({ ...p, category: e.target.value }))}>
                <option value="">Select a category</option>
                {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="form-row">
              <div className="form-label">Website</div>
              <input className="form-input" type="url" value={form.website}
                onChange={e => setForm(p => ({ ...p, website: e.target.value }))}
                placeholder="https://yourwebsite.com" />
            </div>
          </>
        )}

        <div className="save-row">
          <button className="save-btn" onClick={saveProfile} disabled={saving || loading}>
            {saving ? "Saving…" : "Save Changes"}
          </button>
          {saved      && <div className="save-success">✓ Changes saved</div>}
          {saveError  && <div className="save-error">{saveError}</div>}
        </div>
      </div>

      {/* Danger Zone */}
      <div className="danger-zone">
        <div className="danger-title">⚠ Danger Zone</div>
        <div className="danger-desc">
          Deactivating your business account will remove all channels, broadcasts, and team access.
          This action cannot be undone.
        </div>
        <button className="deactivate-btn" onClick={() => { setShowDeactivate(true); setDeactivateError(""); }}>
          Deactivate Business Account
        </button>
      </div>

      {/* Deactivate Modal */}
      {showDeactivate && (
        <div className="modal-overlay"
          onClick={e => { if (e.target === e.currentTarget) { setShowDeactivate(false); setDeactivateInput(""); } }}>
          <div className="modal-box">
            <div className="modal-icon">⚠️</div>
            <div className="modal-title">Deactivate Business?</div>
            <div className="modal-sub">
              This will permanently remove access for all team members and delete your channels
              and broadcasts. Type <strong style={{ color: "#FF6B6B" }}>DELETE</strong> to confirm.
            </div>
            <div className="modal-label">Type DELETE to confirm</div>
            <input
              className="modal-input"
              value={deactivateInput}
              onChange={e => setDeactivateInput(e.target.value)}
              placeholder="DELETE"
            />
            {deactivateError && <div className="modal-error">{deactivateError}</div>}
            <div className="modal-actions">
              <button className="m-cancel" onClick={() => { setShowDeactivate(false); setDeactivateInput(""); }}>
                Cancel
              </button>
              <button
                className="m-deactivate"
                disabled={deactivateInput !== "DELETE" || deactivating}
                onClick={deactivateBusiness}
              >
                {deactivating ? "Deactivating…" : "Deactivate"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}