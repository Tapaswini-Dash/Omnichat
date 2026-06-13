import { useState, useRef } from "react";
import { createGroup } from "../../utils/api";
import api from "../../utils/api";

const S = `
  .crm-backdrop {
    position: fixed; inset: 0;
    background: rgba(0,0,0,0.75);
    backdrop-filter: blur(8px);
    z-index: 300;
    display: flex; align-items: center; justify-content: center;
    animation: fadeIn 0.15s ease;
  }
  @keyframes fadeIn { from { opacity:0; } to { opacity:1; } }

  .crm-modal {
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: var(--radius);
    width: 460px; max-width: 96vw;
    box-shadow: 0 24px 80px rgba(0,0,0,0.7), 0 0 0 1px rgba(251,146,60,0.06);
    animation: slideUp 0.22s cubic-bezier(0.34,1.56,0.64,1);
  }
  @keyframes slideUp {
    from { opacity:0; transform: translateY(28px) scale(0.96); }
    to   { opacity:1; transform: translateY(0) scale(1); }
  }
  .crm-header {
    display: flex; align-items: center; justify-content: space-between;
    padding: 18px 22px 14px; border-bottom: 1px solid var(--border);
  }
  .crm-title { font-family: 'Syne', sans-serif; font-size: 1.05rem; font-weight: 700; color: var(--text); }
  .crm-close {
    background: var(--surface2); border: 1px solid var(--border);
    border-radius: 8px; color: var(--text2); width: 30px; height: 30px;
    display: flex; align-items: center; justify-content: center;
    cursor: pointer; font-size: 0.85rem; transition: all 0.15s;
  }
  .crm-close:hover { background: var(--surface3); color: var(--text); }

  .crm-tabs { display: flex; border-bottom: 1px solid var(--border); }
  .crm-tab {
    flex: 1; padding: 11px 0; background: transparent; border: none;
    font-size: 0.85rem; font-weight: 600; font-family: 'Instrument Sans', sans-serif;
    color: var(--text3); cursor: pointer; border-bottom: 2px solid transparent;
    transition: all 0.15s;
  }
  .crm-tab.active { color: var(--amber); border-bottom-color: var(--amber); }

  .crm-body { padding: 18px 22px 22px; }
  .crm-label {
    font-size: 0.72rem; font-weight: 700; color: var(--text3);
    text-transform: uppercase; letter-spacing: 0.08em; margin-bottom: 6px; display: block;
  }
  .crm-input {
    width: 100%; background: var(--surface2); border: 1px solid var(--border);
    border-radius: var(--radius-sm); padding: 9px 12px; color: var(--text);
    font-size: 0.875rem; font-family: 'Instrument Sans', sans-serif;
    outline: none; transition: border-color 0.15s; margin-bottom: 14px;
  }
  .crm-input::placeholder { color: var(--text3); }
  .crm-input:focus { border-color: var(--amber-dim); }

  .crm-results {
    max-height: 200px; overflow-y: auto;
    scrollbar-width: thin; scrollbar-color: var(--surface3) transparent;
    margin-bottom: 12px;
  }
  .crm-user {
    display: flex; align-items: center; gap: 10px;
    padding: 8px 10px; border-radius: var(--radius-sm);
    cursor: pointer; transition: background 0.12s;
  }
  .crm-user:hover { background: var(--surface2); }
  .crm-user.selected { background: rgba(251,146,60,0.08); }
  .crm-user-avatar {
    width: 34px; height: 34px; border-radius: 50%;
    display: flex; align-items: center; justify-content: center;
    font-family: 'Syne', sans-serif; font-weight: 700;
    font-size: 0.78rem; color: #fff; flex-shrink: 0;
  }
  .crm-user-avatar[data-seed="0"] { background: linear-gradient(135deg,#f59e0b,#ef4444); }
  .crm-user-avatar[data-seed="1"] { background: linear-gradient(135deg,#6366f1,#8b5cf6); }
  .crm-user-avatar[data-seed="2"] { background: linear-gradient(135deg,#10b981,#3b82f6); }
  .crm-user-avatar[data-seed="3"] { background: linear-gradient(135deg,#ec4899,#f97316); }
  .crm-user-avatar[data-seed="4"] { background: linear-gradient(135deg,#14b8a6,#6366f1); }
  .crm-user-name  { font-size: 0.875rem; font-weight: 500; color: var(--text); }
  .crm-user-email { font-size: 0.75rem; color: var(--text3); }
  .crm-user-check { margin-left: auto; color: var(--amber); font-size: 0.9rem; }

  .crm-chips { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 12px; }
  .crm-chip {
    display: flex; align-items: center; gap: 5px;
    padding: 3px 10px 3px 8px; background: var(--amber-glow);
    border: 1px solid rgba(251,146,60,0.25); border-radius: 20px;
    font-size: 0.78rem; color: var(--amber);
  }
  .crm-chip-x { background: none; border: none; color: inherit; cursor: pointer; font-size: 0.72rem; padding: 0; line-height: 1; }

  .crm-btn {
    width: 100%; padding: 11px;
    background: linear-gradient(135deg, var(--amber), var(--amber2));
    border: none; border-radius: var(--radius-sm);
    color: #09080a; font-size: 0.9rem; font-weight: 700;
    font-family: 'Syne', sans-serif; cursor: pointer;
    transition: opacity 0.15s; margin-top: 2px;
  }
  .crm-btn:hover { opacity: 0.9; }
  .crm-btn:disabled { opacity: 0.35; cursor: not-allowed; }

  .crm-error {
    font-size: 0.78rem; color: var(--red);
    background: rgba(239,68,68,0.08); border: 1px solid rgba(239,68,68,0.2);
    border-radius: 6px; padding: 6px 10px; margin-bottom: 10px;
  }
`;

function getInitials(n = "") { return n.split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase(); }
function getSeed(n = "")     { return n.charCodeAt(0) % 5; }

export default function CreateRoomModal({ onClose, onRoomCreated, currentUser }) {
  const [tab,       setTab]       = useState("dm");
  const [search,    setSearch]    = useState("");
  const [results,   setResults]   = useState([]);
  const [searching, setSearching] = useState(false);
  const [selected,  setSelected]  = useState([]);
  const [groupName, setGroupName] = useState("");
  const [groupDesc, setGroupDesc] = useState("");
  const [loading,   setLoading]   = useState(false);
  const [error,     setError]     = useState("");
  const [searchError, setSearchError] = useState(""); 
  const debounce = useRef(null);

  const doSearch = async (q) => {
    if (!q.trim()) { setResults([]); setSearchError(null); return; }
    setSearching(true);
    setSearchError(null);
    try {
      const res = await api.get(`/users?q=${encodeURIComponent(q)}`);
      setResults((res.data?.users || res.data || []).filter(u => u.user_id !== currentUser?.user_id));
    } catch (err) {
      console.error("User search failed:", err);
      setSearchError("Failed to search users. Check connection.");
      setResults([]);
    } finally { setSearching(false); }
  };

  const handleSearch = (e) => {
    setSearch(e.target.value);
    clearTimeout(debounce.current);
    debounce.current = setTimeout(() => doSearch(e.target.value), 350);
  };

  const toggleUser = (u) => {
    setSelected(prev =>
      prev.find(x => x.user_id === u.user_id)
        ? prev.filter(x => x.user_id !== u.user_id)
        : [...prev, u]
    );
  };

  const isSelected = (u) => !!selected.find(x => x.user_id === u.user_id);

  // Start a DM — no DB call needed. The first socket message creates the room implicitly.
  // We just pass the contact info up so the UI can open the chat window.
  const handleStartDM = (u) => {
    onRoomCreated?.({
      type:          "dm",
      user_id:       u.user_id,
      other_user_id: u.user_id,
      name:          u.username,
      username:      u.username,
      profile_pic:   u.profile_pic,
    });
    onClose();
  };

  // FIX: createGroup now accepts a JSON body with group_name, group_description, member_ids
  // (was broken: called createGroup(groupName, groupDescription) which ignored member_ids
  //  and posted to wrong URL "/messages/groups/create")
  const handleCreateGroup = async () => {
    setError("");
    if (!groupName.trim()) { setError("Group name is required."); return; }
    setLoading(true);
    try {
      const res = await createGroup({
        group_name:        groupName.trim(),
        group_description: groupDesc.trim(),
        member_ids:        selected.map(u => u.user_id),
      });
      // res.data has { group_id, group_name, invite_link, member_count }
      onRoomCreated?.({ ...res.data, type: "group" });
      onClose();
    } catch (e) {
      setError(e?.response?.data?.detail || "Failed to create group. Try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <style>{S}</style>
      <div className="crm-backdrop" onClick={e => e.target === e.currentTarget && onClose()}>
        <div className="crm-modal">
          <div className="crm-header">
            <span className="crm-title">New Conversation</span>
            <button className="crm-close" onClick={onClose}>✕</button>
          </div>

          <div className="crm-tabs">
            <button
              className={`crm-tab${tab === "dm" ? " active" : ""}`}
              onClick={() => { setTab("dm"); setSearch(""); setResults([]); }}>
              💬 Direct Message
            </button>
            <button
              className={`crm-tab${tab === "group" ? " active" : ""}`}
              onClick={() => { setTab("group"); setSearch(""); setResults([]); }}>
              👥 New Group
            </button>
          </div>

          <div className="crm-body">
            {tab === "dm" ? (
              <>
                <label className="crm-label">Find someone</label>
                <input
                  className="crm-input"
                  placeholder="Search by name or email…"
                  value={search}
                  onChange={handleSearch}
                  autoFocus
                />
                {searchError && (
                  <div className="crm-error" style={{ marginBottom: 12 }}>
                    {searchError}
                  </div>
                )}
                <div className="crm-results">
                  {searching && (
                    <div style={{ color:"var(--text3)", fontSize:"0.8rem", padding:"8px 10px" }}>Searching…</div>
                  )}
                  {!searching && results.map(u => (
                    <div key={u.user_id} className="crm-user" onClick={() => handleStartDM(u)}>
                      <div className="crm-user-avatar" data-seed={getSeed(u.username)}>
                        {u.profile_pic
                          ? <img src={u.profile_pic} alt="" style={{ width:"100%", height:"100%", borderRadius:"50%", objectFit:"cover" }} />
                          : getInitials(u.username)}
                      </div>
                      <div>
                        <div className="crm-user-name">{u.username}</div>
                        <div className="crm-user-email">{u.email}</div>
                      </div>
                    </div>
                  ))}
                  {!searching && search && !results.length && !searchError && (
                    <div style={{ color:"var(--text3)", fontSize:"0.8rem", padding:"8px 10px" }}>No users found</div>
                  )}
                </div>
              </>
            ) : (
              <>
                {error && <div className="crm-error">{error}</div>}
                <label className="crm-label">Group name *</label>
                <input
                  className="crm-input"
                  placeholder="e.g. Project Alpha, Study Crew…"
                  value={groupName}
                  onChange={e => setGroupName(e.target.value)}
                  autoFocus
                />
                <label className="crm-label">Description</label>
                <input
                  className="crm-input"
                  placeholder="What's this group about?"
                  value={groupDesc}
                  onChange={e => setGroupDesc(e.target.value)}
                />
                <label className="crm-label">Add members</label>
                {selected.length > 0 && (
                  <div className="crm-chips">
                    {selected.map(u => (
                      <span className="crm-chip" key={u.user_id}>
                        {u.username}
                        <button className="crm-chip-x" onClick={() => toggleUser(u)}>✕</button>
                      </span>
                    ))}
                  </div>
                )}
                <input
                  className="crm-input"
                  placeholder="Search users to add…"
                  value={search}
                  onChange={handleSearch}
                />
                {searchError && (
                  <div className="crm-error" style={{ marginBottom: 12 }}>
                    {searchError}
                  </div>
                )}
                <div className="crm-results">
                  {results.map(u => (
                    <div
                      key={u.user_id}
                      className={`crm-user${isSelected(u) ? " selected" : ""}`}
                      onClick={() => toggleUser(u)}>
                      <div className="crm-user-avatar" data-seed={getSeed(u.username)}>
                        {getInitials(u.username)}
                      </div>
                      <div>
                        <div className="crm-user-name">{u.username}</div>
                      </div>
                      {isSelected(u) && <span className="crm-user-check">✓</span>}
                    </div>
                  ))}
                </div>
                <button
                  className="crm-btn"
                  disabled={!groupName.trim() || loading}
                  onClick={handleCreateGroup}>
                  {loading
                    ? "Creating…"
                    : `Create Group${selected.length ? ` with ${selected.length} member${selected.length > 1 ? "s" : ""}` : ""}`}
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </>
  );
}