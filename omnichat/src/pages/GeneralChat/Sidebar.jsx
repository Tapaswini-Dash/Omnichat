import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useSocket } from "../../context/SocketContext";
import { formatTime, getInitials, truncate } from "../../utils/formatters";

const S = `
  /* position:relative on root so absolute + button is scoped to sidebar */
  .cl-sidebar { display:flex; flex-direction:column; height:100%; background:var(--sidebar-bg,var(--surface)); overflow:hidden; position:relative; }

  /* ── Header ── */
  .cl-header { padding:14px 14px 10px; border-bottom:1px solid var(--border); flex-shrink:0; }
  .cl-header-row1 { display:flex; align-items:center; justify-content:space-between; margin-bottom:10px; }
  .cl-logo { display:flex; align-items:center; gap:8px; }
  .cl-logo-mark { width:30px; height:30px; background:linear-gradient(135deg,var(--amber),var(--amber2)); border-radius:8px; display:flex; align-items:center; justify-content:center; font-size:.88rem; font-weight:800; color:#0a0608; font-family:'Syne',sans-serif; flex-shrink:0; box-shadow:0 0 14px rgba(251,146,60,.25); }
  .cl-logo-text { font-family:'Syne',sans-serif; font-size:1rem; font-weight:700; color:var(--text); letter-spacing:-.02em; }
  .cl-mode-pill { font-size:.6rem; font-weight:700; letter-spacing:.06em; text-transform:uppercase; padding:2px 7px; border-radius:10px; background:rgba(251,146,60,.12); color:var(--amber); border:1px solid rgba(251,146,60,.25); }
  .cl-header-actions { display:flex; align-items:center; gap:4px; }
  .cl-icon-btn { width:32px; height:32px; border-radius:8px; background:transparent; border:1px solid transparent; color:var(--text3); display:flex; align-items:center; justify-content:center; cursor:pointer; font-size:.95rem; transition:all var(--transition); flex-shrink:0; }
  .cl-icon-btn:hover { background:var(--surface2); border-color:var(--border); color:var(--text2); }

  /* Search */
  .cl-search-wrap { position:relative; }
  .cl-search-icon { position:absolute; left:10px; top:50%; transform:translateY(-50%); color:var(--text3); font-size:.82rem; pointer-events:none; }
  .cl-search { width:100%; background:var(--surface2); border:1px solid var(--border); border-radius:var(--radius-sm); padding:7px 12px 7px 30px; color:var(--text); font-size:.82rem; font-family:'Instrument Sans',sans-serif; outline:none; transition:border-color var(--transition); }
  .cl-search::placeholder { color:var(--text3); }
  .cl-search:focus { border-color:var(--amber-dim); }

  /* Tabs */
  .cl-tabs { display:flex; gap:2px; padding:7px 14px; border-bottom:1px solid var(--border); flex-shrink:0; }
  .cl-tab { flex:1; padding:5px 4px; border-radius:var(--radius-sm); border:none; background:transparent; color:var(--text3); font-size:.75rem; font-weight:600; font-family:'Instrument Sans',sans-serif; cursor:pointer; transition:all var(--transition); text-align:center; }
  .cl-tab:hover { background:var(--surface2); color:var(--text2); }
  .cl-tab.active { background:var(--amber-glow); color:var(--amber); border:1px solid rgba(251,146,60,.2); }

  /* Room list — extra bottom padding so last room isn't hidden behind the + button */
  .cl-rooms { flex:1; overflow-y:auto; overscroll-behavior:contain; scrollbar-width:thin; scrollbar-color:var(--surface3) transparent; padding:6px 8px 80px; display:flex; flex-direction:column; gap:1px; }
  .cl-rooms::-webkit-scrollbar { width:3px; }
  .cl-rooms::-webkit-scrollbar-thumb { background:var(--surface3); border-radius:3px; }
  .cl-section-label { font-size:.63rem; font-weight:700; letter-spacing:.1em; text-transform:uppercase; color:var(--text3); padding:8px 8px 3px; }

  /* Room row */
  .cl-room { display:flex; align-items:center; gap:10px; padding:9px 8px; border-radius:var(--radius-sm); cursor:pointer; border:1px solid transparent; transition:background var(--transition),border-color var(--transition); min-width:0; }
  .cl-room:hover { background:var(--surface2); }
  .cl-room.active { background:var(--amber-glow); border-color:rgba(251,146,60,.2); }
  .cl-room.active .cl-room-name { color:var(--amber); }

  /* Avatar */
  .cl-av { width:42px; height:42px; border-radius:50%; display:flex; align-items:center; justify-content:center; font-family:'Syne',sans-serif; font-weight:700; font-size:.9rem; color:#fff; position:relative; flex-shrink:0; }
  .cl-av img { width:100%; height:100%; border-radius:50%; object-fit:cover; }
  .cl-av[data-seed="0"] { background:linear-gradient(135deg,#f59e0b,#ef4444); }
  .cl-av[data-seed="1"] { background:linear-gradient(135deg,#6366f1,#8b5cf6); }
  .cl-av[data-seed="2"] { background:linear-gradient(135deg,#10b981,#3b82f6); }
  .cl-av[data-seed="3"] { background:linear-gradient(135deg,#ec4899,#f97316); }
  .cl-av[data-seed="4"] { background:linear-gradient(135deg,#14b8a6,#6366f1); }
  .cl-dot { position:absolute; bottom:1px; right:1px; width:10px; height:10px; border-radius:50%; border:2px solid var(--sidebar-bg,var(--surface)); }
  .cl-dot.on { background:var(--green); }
  .cl-dot.off { background:var(--text3); }
  .cl-gbadge { position:absolute; bottom:-1px; right:-1px; font-size:.58rem; background:var(--surface3); border-radius:4px; padding:1px 3px; }

  /* Room body */
  .cl-room-body { flex:1; min-width:0; display:flex; flex-direction:column; gap:1px; overflow:hidden; }
  .cl-room-row1 { display:flex; align-items:baseline; gap:6px; min-width:0; }
  .cl-room-name { font-weight:600; font-size:.838rem; color:var(--text); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; flex:1; min-width:0; }
  .cl-room-time { font-size:.68rem; color:var(--text3); flex-shrink:0; white-space:nowrap; }
  .cl-room-time.unread { color:var(--amber); }
  .cl-room-row2 { display:flex; align-items:center; gap:5px; min-width:0; }
  .cl-preview { font-size:.775rem; color:var(--text3); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; flex:1; min-width:0; }
  .cl-preview.unread { color:var(--text2); font-weight:500; }
  .cl-badge { background:var(--amber); color:#09080a; font-size:.62rem; font-weight:800; border-radius:10px; padding:1px 6px; min-width:18px; text-align:center; flex-shrink:0; }

  /* Footer */
  .cl-footer { flex-shrink:0; border-top:1px solid var(--border); padding:10px 12px; display:flex; align-items:center; gap:9px; background:var(--sidebar-bg,var(--surface)); }
  .cl-footer-info { flex:1; min-width:0; display:flex; flex-direction:column; gap:1px; }
  .cl-footer-name { font-size:.838rem; font-weight:600; color:var(--text); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
  .cl-footer-status { font-size:.7rem; color:var(--green); }
  .cl-footer-btn { width:30px; height:30px; background:transparent; border:1px solid transparent; border-radius:8px; color:var(--text3); cursor:pointer; display:flex; align-items:center; justify-content:center; font-size:.95rem; transition:all var(--transition); }
  .cl-footer-btn:hover { background:rgba(239,68,68,.1); border-color:rgba(239,68,68,.2); color:var(--red); }

  /* ── + NEW CHAT BUTTON: absolute, bottom-right of sidebar, above footer ── */
  .cl-new-btn {
    position: absolute;
    bottom: 62px;          /* sits just above the footer bar height */
    right: 14px;
    width: 46px;
    height: 46px;
    border-radius: 50%;
    background: linear-gradient(135deg, var(--amber), var(--amber2,#f97316));
    border: none;
    color: #09080a;
    font-size: 1.6rem;
    font-weight: 300;
    line-height: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    box-shadow: 0 4px 18px rgba(251,146,60,.45);
    transition: transform .2s cubic-bezier(.34,1.56,.64,1), box-shadow .2s;
    z-index: 20;
  }
  .cl-new-btn:hover  { transform: scale(1.12) rotate(90deg); box-shadow: 0 6px 26px rgba(251,146,60,.6); }
  .cl-new-btn:active { transform: scale(.93); }

  /* Empty */
  .cl-empty { flex:1; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:8px; color:var(--text3); padding:24px 12px; text-align:center; }

  /* Skeleton */
  .cl-skel { display:flex; align-items:center; gap:10px; padding:9px 8px; }
  .cl-skel-av { width:42px; height:42px; border-radius:50%; background:var(--surface2); flex-shrink:0; animation:sk 1.5s ease-in-out infinite; }
  .cl-skel-body { flex:1; display:flex; flex-direction:column; gap:6px; }
  .cl-skel-line { height:9px; border-radius:6px; background:var(--surface2); animation:sk 1.5s ease-in-out infinite; }
  .cl-skel-line.s { width:55%; }
  @keyframes sk { 0%,100%{opacity:.5} 50%{opacity:1} }

  /* Modal */
  .cl-modal-backdrop { position:fixed; inset:0; background:rgba(0,0,0,.72); backdrop-filter:blur(8px); z-index:200; display:flex; align-items:center; justify-content:center; animation:fi .15s ease; }
  @keyframes fi { from{opacity:0} to{opacity:1} }
  .cl-modal { background:var(--surface); border:1px solid var(--border); border-radius:var(--radius); width:460px; max-width:96vw; box-shadow:var(--shadow); animation:su .2s cubic-bezier(.34,1.56,.64,1); }
  @keyframes su { from{opacity:0;transform:translateY(28px) scale(.96)} to{opacity:1;transform:translateY(0) scale(1)} }
  .cl-modal-header { display:flex; align-items:center; justify-content:space-between; padding:16px 20px 12px; border-bottom:1px solid var(--border); }
  .cl-modal-title { font-family:'Syne',sans-serif; font-size:1rem; font-weight:700; color:var(--text); }
  .cl-modal-close { background:var(--surface2); border:1px solid var(--border); border-radius:8px; color:var(--text2); width:28px; height:28px; display:flex; align-items:center; justify-content:center; cursor:pointer; font-size:.82rem; transition:all var(--transition); }
  .cl-modal-close:hover { background:var(--surface3); color:var(--text); }
  .cl-modal-tabs { display:flex; border-bottom:1px solid var(--border); }
  .cl-modal-tab { flex:1; padding:10px 0; background:transparent; border:none; font-size:.85rem; font-weight:600; font-family:'Instrument Sans',sans-serif; color:var(--text3); cursor:pointer; border-bottom:2px solid transparent; transition:all var(--transition); }
  .cl-modal-tab.active { color:var(--amber); border-bottom-color:var(--amber); }
  .cl-modal-body { padding:14px 20px 18px; }
  .cl-label { font-size:.72rem; font-weight:600; color:var(--text3); text-transform:uppercase; letter-spacing:.06em; margin-bottom:5px; display:block; }
  .cl-inp { width:100%; background:var(--surface2); border:1px solid var(--border); border-radius:var(--radius-sm); padding:8px 11px; color:var(--text); font-size:.862rem; font-family:'Instrument Sans',sans-serif; outline:none; transition:border-color var(--transition); margin-bottom:12px; }
  .cl-inp::placeholder { color:var(--text3); }
  .cl-inp:focus { border-color:var(--amber-dim); }
  .cl-user-row { display:flex; align-items:center; gap:10px; padding:8px 10px; border-radius:var(--radius-sm); cursor:pointer; transition:background var(--transition); }
  .cl-user-row:hover { background:var(--surface2); }
  .cl-chips { display:flex; flex-wrap:wrap; gap:6px; margin-bottom:10px; }
  .cl-chip { display:flex; align-items:center; gap:5px; padding:3px 9px 3px 7px; background:var(--amber-glow); border:1px solid rgba(251,146,60,.25); border-radius:20px; font-size:.75rem; color:var(--amber); }
  .cl-chip-x { background:none; border:none; color:var(--amber); cursor:pointer; font-size:.72rem; padding:0; }
  .cl-modal-btn { width:100%; padding:10px; background:linear-gradient(135deg,var(--amber),var(--amber2)); border:none; border-radius:var(--radius-sm); color:#09080a; font-size:.875rem; font-weight:700; font-family:'Syne',sans-serif; cursor:pointer; transition:opacity var(--transition); margin-top:4px; }
  .cl-modal-btn:hover { opacity:.9; }
  .cl-modal-btn:disabled { opacity:.4; cursor:not-allowed; }
`;

function seed(n = "") { return n.charCodeAt(0) % 5; }

function Av({ name="?", img, size=42, online, isGroup }) {
  const st = { width:size, height:size, fontSize: size>36 ? ".9rem" : ".72rem" };
  return (
    <div className="cl-av" data-seed={seed(name)} style={st}>
      {img ? <img src={img} alt={name} /> : getInitials(name)}
      {isGroup ? <span className="cl-gbadge">👥</span> : <span className={`cl-dot ${online?"on":"off"}`} />}
    </div>
  );
}

function Skel() {
  return Array.from({length:6}).map((_,i) => (
    <div className="cl-skel" key={i}>
      <div className="cl-skel-av" style={{animationDelay:`${i*.08}s`}} />
      <div className="cl-skel-body">
        <div className="cl-skel-line" style={{animationDelay:`${i*.08}s`}} />
        <div className="cl-skel-line s" style={{animationDelay:`${i*.08+.1}s`}} />
      </div>
    </div>
  ));
}

function Modal({ onClose, onCreated, currentUser }) {
  const [tab,    setTab]    = useState("dm");
  const [q,      setQ]      = useState("");
  const [res,    setRes]    = useState([]);
  const [busy,   setBusy]   = useState(false);
  const [gName,  setGName]  = useState("");
  const [gDesc,  setGDesc]  = useState("");
  const [picked, setPicked] = useState([]);
  const [saving, setSaving] = useState(false);
  const timer = useRef(null);

  useEffect(() => { doSearch(""); }, []);

  const doSearch = async (val) => {
    setBusy(true);
    try {
      const { default: api } = await import("../../utils/api");
      const r = await api.get(val.trim() ? `/users?q=${encodeURIComponent(val)}` : "/users");
      const list = r.data?.users || (Array.isArray(r.data) ? r.data : []);
      setRes(list.filter(u => Number(u.user_id) !== Number(currentUser?.user_id)));
    } catch { setRes([]); }
    finally { setBusy(false); }
  };

  const handleQ = (e) => {
    setQ(e.target.value);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => doSearch(e.target.value), 300);
  };

  const startDM = (u) => {
    onCreated({ type:"dm", user_id:u.user_id, name:u.username, username:u.username, profile_pic:u.profile_pic||u.avatar });
    onClose();
  };

  const toggle = (u) => setPicked(p => p.find(x=>x.user_id===u.user_id) ? p.filter(x=>x.user_id!==u.user_id) : [...p,u]);

  const createGroup = async () => {
    if (!gName.trim()) return;
    setSaving(true);
    try {
      const { createGroup: cg } = await import("../../utils/api");
      const r = await cg({ group_name:gName, group_description:gDesc, member_ids:picked.map(u=>u.user_id) });
      onCreated({ ...(r.data||r), type:"group" });
      onClose();
    } catch(e) { console.error(e); }
    finally { setSaving(false); }
  };

  return (
    <div className="cl-modal-backdrop" onClick={e=>e.target===e.currentTarget&&onClose()}>
      <div className="cl-modal">
        <div className="cl-modal-header">
          <span className="cl-modal-title">New Conversation</span>
          <button className="cl-modal-close" onClick={onClose}>✕</button>
        </div>
        <div className="cl-modal-tabs">
          {["dm","group"].map(t => (
            <button key={t} className={`cl-modal-tab${tab===t?" active":""}`}
              onClick={()=>{setTab(t);setQ("");doSearch("");}}>
              {t==="dm"?"💬 Direct Message":"👥 New Group"}
            </button>
          ))}
        </div>
        <div className="cl-modal-body">
          {tab==="dm" ? (
            <>
              <label className="cl-label">Find someone</label>
              <input className="cl-inp" placeholder="Search by name or email…" value={q} onChange={handleQ} autoFocus />
              <div style={{maxHeight:260,overflowY:"auto"}}>
                {busy && <div style={{color:"var(--text3)",fontSize:".8rem",padding:"8px 10px"}}>Loading…</div>}
                {!busy && res.length===0 && <div style={{color:"var(--text3)",fontSize:".8rem",padding:"8px 10px"}}>No users found</div>}
                {!busy && res.map(u=>(
                  <div key={u.user_id} className="cl-user-row" onClick={()=>startDM(u)}>
                    <Av name={u.username} img={u.avatar||u.profile_pic} size={34} />
                    <div>
                      <div style={{fontSize:".862rem",fontWeight:500,color:"var(--text)"}}>{u.username}</div>
                      <div style={{fontSize:".72rem",color:"var(--text3)"}}>{u.email}</div>
                    </div>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <>
              <label className="cl-label">Group name *</label>
              <input className="cl-inp" placeholder="e.g. Weekend Plans" value={gName} onChange={e=>setGName(e.target.value)} autoFocus />
              <label className="cl-label">Description</label>
              <input className="cl-inp" placeholder="What's this group about?" value={gDesc} onChange={e=>setGDesc(e.target.value)} />
              <label className="cl-label">Add members</label>
              {picked.length>0 && (
                <div className="cl-chips">
                  {picked.map(u=>(
                    <span className="cl-chip" key={u.user_id}>{u.username}
                      <button className="cl-chip-x" onClick={()=>toggle(u)}>✕</button>
                    </span>
                  ))}
                </div>
              )}
              <input className="cl-inp" placeholder="Search users…" value={q} onChange={handleQ} />
              <div style={{maxHeight:140,overflowY:"auto",marginBottom:10}}>
                {res.map(u=>(
                  <div key={u.user_id} className="cl-user-row"
                    style={{background:picked.find(x=>x.user_id===u.user_id)?"var(--amber-glow)":""}}
                    onClick={()=>toggle(u)}>
                    <Av name={u.username} size={30} />
                    <div style={{fontSize:".862rem",fontWeight:500,color:"var(--text)"}}>{u.username}</div>
                    {picked.find(x=>x.user_id===u.user_id)&&<span style={{marginLeft:"auto",color:"var(--amber)"}}>✓</span>}
                  </div>
                ))}
              </div>
              <button className="cl-modal-btn" disabled={!gName.trim()||saving} onClick={createGroup}>
                {saving?"Creating…":`Create Group${picked.length?` (${picked.length})`:`)`}`}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default function Sidebar({ rooms, roomsLoading, activeRoom, setActiveRoom, currentUser, onOpenSettings, onRoomsChange }) {
  const navigate        = useNavigate();
  const { logout }      = useAuth();
  const { onlineUsers } = useSocket();
  const [search,    setSearch]    = useState("");
  const [tab,       setTab]       = useState("all");
  const [showModal, setShowModal] = useState(false);
  const [unreadOv,  setUnreadOv]  = useState({});
  const myId = Number(currentUser?.user_id);

  const safeDMs  = rooms.filter(r => !r.group_id && !r.room_id?.startsWith("group_") && Number(r.user_id) !== myId);
  const grps     = rooms.filter(r => r.type==="group" || !!r.group_id);

  const matches = (r) => {
    const name = (r.name||r.group_name||r.username||"").toLowerCase();
    return !search || name.includes(search.toLowerCase());
  };

  const fDMs  = safeDMs.filter(r => matches(r) && (tab==="all"||(tab==="unread"&&(r.unread_count||0)>0)));
  const fGrps = grps.filter(r  => matches(r) && (tab==="all"||tab==="groups"||(tab==="unread"&&(r.unread_count||0)>0)));

  const isActive = (r) => {
    if (!activeRoom) return false;
    if (r.group_id&&activeRoom.group_id) return r.group_id===activeRoom.group_id;
    return Number(r.user_id)===Number(activeRoom.user_id);
  };

  const handleSelect = (r) => {
    const key = r.group_id||r.user_id;
    setUnreadOv(p => ({...p,[key]:0}));
    setActiveRoom(r);
  };

  const getUnread = (r) => {
    const key = r.group_id||r.user_id;
    return key in unreadOv ? unreadOv[key] : (r.unread_count||0);
  };

  const renderRoom = (r) => {
    const name   = r.name||r.group_name||r.username||"Unknown";
    const prev   = r.last_message?.content||"";
    const time   = r.last_message?.timestamp||r.updated_at;
    const unread = getUnread(r);
    const isGrp  = r.type==="group"||!!r.group_id;
    const online = !isGrp && onlineUsers?.has(Number(r.user_id));
    const active = isActive(r);
    const img    = r.group_icon||r.profile_pic||r.avatar;
    return (
      <div key={r.group_id||r.user_id} className={`cl-room${active?" active":""}`} onClick={()=>handleSelect(r)}>
        <Av name={name} img={img} size={42} online={online} isGroup={isGrp} />
        <div className="cl-room-body">
          <div className="cl-room-row1">
            <span className="cl-room-name">{name}</span>
            {time && <span className={`cl-room-time${unread>0?" unread":""}`}>{formatTime(time)}</span>}
          </div>
          <div className="cl-room-row2">
            <span className={`cl-preview${unread>0?" unread":""}`}>
              {truncate(prev,34)||(isGrp?"Group conversation":"Start chatting")}
            </span>
            {unread>0 && <span className="cl-badge">{unread>99?"99+":unread}</span>}
          </div>
        </div>
      </div>
    );
  };

  return (
    <>
      <style>{S}</style>
      <div className="cl-sidebar">

        {/* Header — + button removed from here */}
        <div className="cl-header">
          <div className="cl-header-row1">
            <div className="cl-logo">
              <div className="cl-logo-mark">OC</div>
              <span className="cl-logo-text">OmniChat</span>
              <span className="cl-mode-pill">Personal</span>
            </div>
            <div className="cl-header-actions">
              <button className="cl-icon-btn" title="Settings" onClick={onOpenSettings}>⚙</button>
            </div>
          </div>
          <div className="cl-search-wrap">
            <span className="cl-search-icon">🔍</span>
            <input className="cl-search" placeholder="Search conversations…" value={search} onChange={e=>setSearch(e.target.value)} />
          </div>
        </div>

        <div className="cl-tabs">
          {["all","unread","groups"].map(t=>(
            <button key={t} className={`cl-tab${tab===t?" active":""}`} onClick={()=>setTab(t)}>
              {t.charAt(0).toUpperCase()+t.slice(1)}
            </button>
          ))}
        </div>

        <div className="cl-rooms">
          {roomsLoading ? <Skel /> : (
            <>
              {tab==="unread" && (
                [...fDMs,...fGrps].length===0
                  ? <div className="cl-empty"><span>✅</span><span style={{fontSize:".78rem"}}>All caught up!</span></div>
                  : [...fDMs,...fGrps].map(renderRoom)
              )}
              {tab==="groups" && (
                fGrps.length===0
                  ? <div className="cl-empty"><span>👥</span><span style={{fontSize:".78rem"}}>No groups yet.</span></div>
                  : fGrps.map(renderRoom)
              )}
              {tab==="all" && (
                fDMs.length===0&&fGrps.length===0
                  ? <div className="cl-empty"><span style={{fontSize:"1.8rem"}}>💬</span><span style={{fontSize:".78rem",lineHeight:1.5}}>{search?"No results":"No conversations yet.\nHit ＋ to start one!"}</span></div>
                  : <>
                      {fDMs.length>0&&(
                        <>{fGrps.length>0&&<div className="cl-section-label">Direct Messages</div>}{fDMs.map(renderRoom)}</>
                      )}
                      {fGrps.length>0&&(
                        <>{fDMs.length>0&&<div className="cl-section-label" style={{marginTop:6}}>Groups</div>}{fGrps.map(renderRoom)}</>
                      )}
                    </>
              )}
            </>
          )}
        </div>

        {/* ── + button: absolute bottom-right of sidebar, above footer ── */}
        <button
          className="cl-new-btn"
          title="New conversation"
          onClick={() => setShowModal(true)}
        >
          +
        </button>

        <div className="cl-footer">
          <Av name={currentUser?.username||"?"} img={currentUser?.avatar||currentUser?.profile_pic} size={34} online />
          <div className="cl-footer-info">
            <div className="cl-footer-name">{currentUser?.username||"You"}</div>
            <div className="cl-footer-status">● Online</div>
          </div>
          <button className="cl-footer-btn" onClick={async()=>{await logout();navigate("/auth");}}>⏻</button>
        </div>
      </div>

      {showModal && <Modal onClose={()=>setShowModal(false)} onCreated={r=>{onRoomsChange?.();setActiveRoom(r);}} currentUser={currentUser} />}
    </>
  );
}