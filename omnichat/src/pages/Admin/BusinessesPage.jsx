import { useState, useEffect } from "react";
import { getAdminBusinesses, verifyBusiness } from "../../utils/api";

const DetailsModal = ({ biz, onClose }) => (
  <div style={{
    position: "fixed", inset: 0, zIndex: 1000,
    background: "rgba(0,0,0,0.65)", backdropFilter: "blur(6px)",
    display: "flex", alignItems: "center", justifyContent: "center",
    padding: 20,
  }} onClick={onClose}>
    <div
      style={{
        background: "#1a1630",
        border: "1px solid rgba(155,114,240,0.2)",
        borderRadius: 18,
        padding: "32px",
        width: "100%",
        maxWidth: 480,
      }}
      onClick={e => e.stopPropagation()}
    >
      {/* Logo / Avatar */}
      <div style={{
        width: 64, height: 64, borderRadius: 16,
        background: "linear-gradient(135deg, #9b72f0, #7c3aed)",
        display: "flex", alignItems: "center", justifyContent: "center",
        fontSize: 28, marginBottom: 16,
      }}>
        {biz.logo ? <img src={biz.logo} alt="" style={{ width: "100%", height: "100%", borderRadius: 16, objectFit: "cover" }} /> : "🏢"}
      </div>

      <h2 style={{ fontFamily: "Syne, sans-serif", fontSize: 22, fontWeight: 800, color: "#fff", margin: "0 0 4px" }}>
        {biz.business_name}
      </h2>
      <p style={{ color: "rgba(255,255,255,0.4)", fontSize: 13, margin: "0 0 20px" }}>
        {biz.category}
      </p>

      <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 24 }}>
        {[
          ["👤 Owner", biz.owner_name],
          ["📧 Email", biz.owner_email],
          ["✅ Verified", biz.is_verified ? "Yes" : "No"],
          ["📅 Joined", biz.created_at ? new Date(biz.created_at).toLocaleDateString() : "—"],
        ].map(([label, val]) => (
          <div key={label} style={{ display: "flex", justifyContent: "space-between", fontSize: 13 }}>
            <span style={{ color: "rgba(255,255,255,0.4)" }}>{label}</span>
            <span style={{ color: "#fff", fontWeight: 500 }}>{val || "—"}</span>
          </div>
        ))}
      </div>

      <button onClick={onClose} style={{
        width: "100%", padding: "11px", borderRadius: 10, border: "1px solid rgba(155,114,240,0.2)",
        background: "transparent", color: "rgba(255,255,255,0.5)", cursor: "pointer", fontSize: 13,
      }}>
        Close
      </button>
    </div>
  </div>
);

const BusinessesPage = () => {
  const [businesses, setBusinesses] = useState([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [verifyingId, setVerifyingId] = useState(null);
  const [detailsBiz, setDetailsBiz] = useState(null);

  useEffect(() => { load(); }, []);

  const load = async () => {
    setLoading(true);
    try {
      const res = await getAdminBusinesses();
      setBusinesses(res.data || []);
    } catch {}
    setLoading(false);
  };

  const handleVerify = async (bizId) => {
    setVerifyingId(bizId);
    try {
      await verifyBusiness(bizId);
      await load();
    } catch {}
    setVerifyingId(null);
  };

  const filtered = businesses.filter(b =>
    !search ||
    b.business_name?.toLowerCase().includes(search.toLowerCase()) ||
    b.owner_email?.toLowerCase().includes(search.toLowerCase()) ||
    b.category?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div style={{ maxWidth: 1200 }}>
      {detailsBiz && <DetailsModal biz={detailsBiz} onClose={() => setDetailsBiz(null)} />}

      {/* Header */}
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontFamily: "Syne, sans-serif", fontSize: 26, fontWeight: 800, color: "#fff", margin: "0 0 4px" }}>
          Businesses
        </h1>
        <p style={{ color: "rgba(255,255,255,0.35)", fontSize: 13, margin: 0 }}>
          {businesses.length} businesses registered • {businesses.filter(b => !b.is_verified).length} pending verification
        </p>
      </div>

      {/* Search */}
      <input
        value={search}
        onChange={e => setSearch(e.target.value)}
        placeholder="🔍  Search by name, email, or category..."
        style={{
          width: "100%", padding: "10px 16px", marginBottom: 20,
          background: "#1a1630", border: "1px solid rgba(155,114,240,0.2)",
          borderRadius: 10, color: "#fff", fontSize: 13,
          outline: "none", fontFamily: "Instrument Sans, sans-serif",
          boxSizing: "border-box",
        }}
      />

      {/* Table */}
      <div style={{
        background: "#1a1630",
        border: "1px solid rgba(155,114,240,0.12)",
        borderRadius: 16,
        overflow: "hidden",
      }}>
        {/* Header row */}
        <div style={{
          display: "grid",
          gridTemplateColumns: "2fr 2fr 120px 80px 160px",
          padding: "12px 20px",
          background: "rgba(155,114,240,0.06)",
          borderBottom: "1px solid rgba(155,114,240,0.1)",
          fontSize: 11, fontWeight: 700,
          color: "rgba(255,255,255,0.3)",
          textTransform: "uppercase", letterSpacing: "0.07em",
          gap: 12,
        }}>
          <span>Business</span>
          <span>Owner</span>
          <span>Category</span>
          <span>Verified</span>
          <span>Actions</span>
        </div>

        {loading && (
          <div style={{ padding: 32, textAlign: "center", color: "rgba(255,255,255,0.3)", fontSize: 13 }}>
            Loading...
          </div>
        )}

        {!loading && filtered.length === 0 && (
          <div style={{ padding: 32, textAlign: "center", color: "rgba(255,255,255,0.3)", fontSize: 13 }}>
            No businesses found
          </div>
        )}

        {filtered.map((b, i) => (
          <div
            key={b.business_id}
            style={{
              display: "grid",
              gridTemplateColumns: "2fr 2fr 120px 80px 160px",
              padding: "14px 20px",
              gap: 12,
              alignItems: "center",
              borderBottom: i < filtered.length - 1 ? "1px solid rgba(255,255,255,0.04)" : "none",
              transition: "background 0.15s",
            }}
            onMouseEnter={e => e.currentTarget.style.background = "rgba(155,114,240,0.04)"}
            onMouseLeave={e => e.currentTarget.style.background = "transparent"}
          >
            {/* Business name */}
            <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
              <div style={{
                width: 36, height: 36, borderRadius: 10, flexShrink: 0,
                background: "linear-gradient(135deg, #9b72f0, #7c3aed)",
                display: "flex", alignItems: "center", justifyContent: "center",
                color: "#fff", fontSize: 13, fontWeight: 700,
              }}>
                {b.business_name?.[0]?.toUpperCase()}
              </div>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 13, fontWeight: 600, color: "#fff", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {b.business_name}
                </div>
                <div style={{ fontSize: 11, color: "rgba(255,255,255,0.3)" }}>
                  #{b.business_id}
                </div>
              </div>
            </div>

            {/* Owner */}
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: 12, color: "#fff", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {b.owner_name || "—"}
              </div>
              <div style={{ fontSize: 11, color: "rgba(255,255,255,0.35)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {b.owner_email || "—"}
              </div>
            </div>

            {/* Category */}
            <span style={{
              padding: "3px 10px", borderRadius: 999,
              background: "rgba(16,185,129,0.1)", color: "#10b981",
              fontSize: 11, fontWeight: 600,
              overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
            }}>
              {b.category || "General"}
            </span>

            {/* Verified */}
            <span style={{ fontSize: 18 }}>
              {b.is_verified ? "✅" : (
                <span style={{
                  padding: "3px 8px", borderRadius: 999,
                  background: "rgba(251,146,60,0.12)", color: "#fb923c",
                  fontSize: 10, fontWeight: 700,
                }}>
                  Pending
                </span>
              )}
            </span>

            {/* Actions */}
            <div style={{ display: "flex", gap: 6 }}>
              <button
                onClick={() => handleVerify(b.business_id)}
                disabled={verifyingId === b.business_id}
                style={{
                  padding: "5px 10px", borderRadius: 7, border: "none",
                  background: b.is_verified ? "rgba(239,68,68,0.1)" : "rgba(16,185,129,0.12)",
                  color: b.is_verified ? "#f87171" : "#10b981",
                  cursor: "pointer", fontSize: 11, fontWeight: 600,
                  flexShrink: 0,
                }}
              >
                {verifyingId === b.business_id
                  ? "..."
                  : b.is_verified
                  ? "Revoke"
                  : "✓ Verify"}
              </button>
              <button
                onClick={() => setDetailsBiz(b)}
                style={{
                  padding: "5px 10px", borderRadius: 7, border: "none",
                  background: "rgba(155,114,240,0.1)", color: "#9b72f0",
                  cursor: "pointer", fontSize: 11, fontWeight: 600,
                  flexShrink: 0,
                }}
              >
                View
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default BusinessesPage;