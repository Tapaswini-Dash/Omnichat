import { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useSocket } from "../../context/SocketContext";
import { getRooms } from "../../utils/api";
import Sidebar from "./Sidebar";
import SettingsModal from "./SettingsModal";

const G = `
  @import url('https://fonts.googleapis.com/css2?family=Syne:wght@400;500;600;700;800&family=Instrument+Sans:ital,wght@0,400;0,500;0,600;1,400&display=swap');
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

  :root, [data-theme="dark"] {
    --bg: #09080a; --bg2: #0e0c10; --surface: #141217; --surface2: #1c1920;
    --surface3: #242130; --border: #2a2535; --amber: #fb923c; --amber2: #f97316;
    --amber-dim: #7c3b1a; --amber-glow: rgba(251,146,60,0.18);
    --text: #f0ece8; --text2: #a09898; --text3: #6a6070;
    --green: #22c55e; --red: #ef4444; --blue: #60a5fa;
    --radius: 14px; --radius-sm: 8px; --shadow: 0 4px 24px rgba(0,0,0,0.5);
    --transition: 0.2s cubic-bezier(0.4,0,0.2,1);
    --sidebar-bg: #141217; --chat-bg: #09080a;
  }
  [data-theme="light"] {
    --bg: #f5f4f7; --bg2: #eeecf2; --surface: #ffffff; --surface2: #f0eef4;
    --surface3: #e4e1ea; --border: #d8d4e2; --amber: #e8720c; --amber2: #d45f00;
    --amber-dim: #f5c49a; --amber-glow: rgba(232,114,12,0.12);
    --text: #1a1523; --text2: #4a3f5c; --text3: #8b7fa0;
    --green: #16a34a; --red: #dc2626; --blue: #2563eb;
    --sidebar-bg: #ffffff; --chat-bg: #f5f4f7;
  }

  .gc-root {
    display: flex; height: 100dvh; width: 100vw;
    background: var(--chat-bg);
    font-family: 'Instrument Sans', sans-serif;
    color: var(--text); overflow: hidden; position: relative;
  }
  .gc-sidebar-wrap {
    position: relative; z-index: 10;
    flex-shrink: 0; width: 300px; height: 100%;
    background: var(--sidebar-bg);
    border-right: 1px solid var(--border);
    box-shadow: 2px 0 12px rgba(0,0,0,0.18);
    display: flex; flex-direction: column;
  }
  .gc-chat-wrap {
    flex: 1; min-width: 0; width: 0; height: 100%;
    display: flex; flex-direction: column;
    position: relative; z-index: 5;
    background: var(--chat-bg);
  }
  .gc-profile-wrap {
    display: none; position: relative; z-index: 10;
    width: 280px; flex-shrink: 0; height: 100%;
    border-left: 1px solid var(--border); flex-direction: column;
  }
  .gc-profile-wrap.open { display: flex; }
  .gc-empty {
    flex: 1; display: flex; flex-direction: column;
    align-items: center; justify-content: center;
    gap: 16px; color: var(--text3); user-select: none;
  }
  .gc-empty-icon  { font-size: 52px; filter: grayscale(.4) opacity(.6); }
  .gc-empty-title { font-family: 'Syne', sans-serif; font-size: 1.2rem; font-weight: 600; color: var(--text2); }
  .gc-empty-sub   { font-size: .875rem; color: var(--text3); text-align: center; max-width: 220px; line-height: 1.5; }
`;

export default function GeneralChatLayout() {
  const navigate = useNavigate();
  const { user, isAuthenticated, loading } = useAuth();
  const { socket } = useSocket();

  const [rooms,        setRooms]        = useState([]);
  const [roomsLoading, setRoomsLoading] = useState(true);
  const [activeRoom,   setActiveRoom]   = useState(null);
  const [showProfile,  setShowProfile]  = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [isDark,       setIsDark]       = useState(true);

  // ── Settings state lives in parent so it survives modal close/reopen ────────
  // Initialized from user object (DB values), updated optimistically on toggle
  const [settings, setSettings] = useState({
    notif_sound:    true,
    notif_previews: true,
    read_receipts:  true,
  });

  const [ChatWindow,       setChatWindow]       = useState(null);
  const [UserProfilePanel, setUserProfilePanel] = useState(null);

  useEffect(() => {
    import("./ChatWindow").then(m => setChatWindow(() => m.default)).catch(() => {});
    import("./UserProfilePanel").then(m => setUserProfilePanel(() => m.default)).catch(() => {});
  }, []);

  // Once user loads from /auth/me, seed settings from DB values
  useEffect(() => {
    if (!user) return;
    setSettings({
      notif_sound:    user.notif_sound    ?? true,
      notif_previews: user.notif_previews ?? true,
      read_receipts:  user.read_receipts  ?? true,
    });
  }, [user]);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", isDark ? "dark" : "light");
  }, [isDark]);

  useEffect(() => {
    if (loading) return;
    if (!isAuthenticated)          { navigate("/auth");     return; }
    if (user?.role === "business") { navigate("/business"); return; }
    if (user?.role === "admin")    { navigate("/admin");    return; }
  }, [isAuthenticated, loading, user, navigate]);

  const loadRooms = useCallback(async () => {
    try {
      const res = await getRooms();
      setRooms(res.data || []);
    } catch (err) { console.error("Failed to load rooms", err); }
    finally { setRoomsLoading(false); }
  }, []);

  useEffect(() => {
    if (!isAuthenticated) return;
    loadRooms();
    const interval = setInterval(loadRooms, 30_000);
    return () => clearInterval(interval);
  }, [isAuthenticated, loadRooms]);

useEffect(() => {
    if (!socket) return;
    socket.on("notification", loadRooms);
    socket.on("new_message", loadRooms);
    return () => {
      socket.off("notification", loadRooms);
      socket.off("new_message", loadRooms);
    };
  }, [socket, loadRooms]);

  if (loading) return null;

  // Merge live settings into user so SettingsModal always gets fresh values on open
  const currentUserWithSettings = user ? { ...user, ...settings } : user;

  return (
    <>
      <style>{G}</style>
      <div className="gc-root">

        <div className="gc-sidebar-wrap">
          <Sidebar
            rooms={rooms}
            roomsLoading={roomsLoading}
            activeRoom={activeRoom}
            setActiveRoom={setActiveRoom}
            currentUser={user}
            onOpenSettings={() => setShowSettings(true)}
            onRoomsChange={loadRooms}
          />
        </div>

        <div className="gc-chat-wrap">
          {activeRoom && ChatWindow ? (
            <ChatWindow
              room={activeRoom}
              currentUser={user}
              onProfileClick={() => setShowProfile(p => !p)}
              onRoomUpdate={loadRooms}
            />
          ) : (
            <div className="gc-empty">
              <div className="gc-empty-icon">💬</div>
              <div className="gc-empty-title">Your conversations</div>
              <div className="gc-empty-sub">Select a chat or start a new conversation</div>
            </div>
          )}
        </div>

        {UserProfilePanel && (
          <div className={`gc-profile-wrap${showProfile ? " open" : ""}`}>
            {console.log("activeRoom:", activeRoom)}
            <UserProfilePanel
              user={activeRoom}
              currentUser={user}
              onClose={() => setShowProfile(false)}
            />
          </div>
        )}

        {showSettings && (
          <SettingsModal
            onClose={() => setShowSettings(false)}
            isDark={isDark}
            setIsDark={setIsDark}
            currentUser={currentUserWithSettings}
            onSettingsChange={(key, val) => setSettings(prev => ({ ...prev, [key]: val }))}
          />
        )}

      </div>
    </>
  );
}