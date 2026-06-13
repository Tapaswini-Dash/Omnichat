/**
 * SettingsModal.jsx  —  src/components/GeneralChat/SettingsModal.jsx
 *
 * How persistence works:
 *   - notif_sound / notif_previews / read_receipts  → saved to DB (PATCH /users/me)
 *                                                     + parent state via onSettingsChange()
 *   - enter_to_send                                 → localStorage only
 *
 * On every re-open, GeneralChatLayout passes `currentUserWithSettings` which
 * merges the live parent state, so the modal always shows the last saved values.
 */

import { useState, useRef } from "react";
import api from "../../utils/api";

const S = `
  .sm-backdrop {
    position: fixed; inset: 0; background: rgba(0,0,0,0.72);
    backdrop-filter: blur(6px); z-index: 200;
    display: flex; align-items: center; justify-content: center;
    animation: smFadeIn .18s ease;
  }
  @keyframes smFadeIn { from{opacity:0} to{opacity:1} }

  .sm-modal {
    background: var(--surface); border: 1px solid var(--border);
    border-radius: var(--radius);
    width: 460px; max-width: 96vw; max-height: 85vh;
    overflow-y: auto;
    box-shadow: 0 24px 80px rgba(0,0,0,.7), 0 0 0 1px rgba(251,146,60,.08);
    animation: smSlideUp .22s cubic-bezier(.34,1.56,.64,1);
    display: flex; flex-direction: column; position: relative;
  }
  @keyframes smSlideUp {
    from { opacity:0; transform:translateY(20px) scale(.97) }
    to   { opacity:1; transform:translateY(0)    scale(1)   }
  }

  .sm-header {
    display: flex; align-items: center; justify-content: space-between;
    padding: 20px 24px 16px; border-bottom: 1px solid var(--border); flex-shrink: 0;
  }
  .sm-title {
    font-family: 'Syne', sans-serif; font-weight: 700;
    font-size: 1.1rem; color: var(--text);
  }
  .sm-close {
    background: var(--surface2); border: 1px solid var(--border); border-radius: 8px;
    color: var(--text2); width: 32px; height: 32px;
    display: flex; align-items: center; justify-content: center;
    cursor: pointer; font-size: 1rem; transition: all .15s;
  }
  .sm-close:hover { background: var(--surface3); color: var(--text); }

  .sm-body { padding: 20px 24px; display: flex; flex-direction: column; gap: 22px; }

  .sm-section-label {
    font-size: .68rem; font-weight: 700; letter-spacing: .1em;
    text-transform: uppercase; color: var(--text3); margin-bottom: 8px;
  }
  .sm-rows { display: flex; flex-direction: column; gap: 8px; }
  .sm-row {
    display: flex; align-items: center; justify-content: space-between;
    padding: 12px 14px; background: var(--surface2);
    border: 1px solid var(--border); border-radius: var(--radius-sm); transition: border-color .15s;
  }
  .sm-row:hover { border-color: rgba(251,146,60,.2); }
  .sm-row-info  { display: flex; flex-direction: column; gap: 2px; }
  .sm-row-label { font-size: .875rem; font-weight: 500; color: var(--text); }
  .sm-row-sub   { font-size: .74rem; color: var(--text3); }

  /* Toggle */
  .sm-toggle { position: relative; width: 44px; height: 24px; flex-shrink: 0; }
  .sm-toggle input { opacity:0; width:0; height:0; position:absolute; }
  .sm-toggle-track {
    position: absolute; inset: 0; background: var(--surface3);
    border: 1px solid var(--border); border-radius: 12px; cursor: pointer;
    transition: background .2s, border-color .2s;
  }
  .sm-toggle-track::after {
    content: ''; position: absolute; width: 18px; height: 18px; top: 2px; left: 2px;
    background: var(--text3); border-radius: 50%; transition: transform .2s, background .2s;
  }
  .sm-toggle input:checked + .sm-toggle-track { background: var(--amber-dim); border-color: var(--amber); }
  .sm-toggle input:checked + .sm-toggle-track::after { transform: translateX(20px); background: var(--amber); }

  .sm-saving {
    font-size: .7rem; color: var(--amber); opacity: 0; transition: opacity .2s;
    align-self: flex-end; margin-top: -14px; margin-right: 2px;
  }
  .sm-saving.visible { opacity: 1; }

  /* Danger */
  .sm-danger {
    padding: 12px 14px; background: rgba(239,68,68,.05);
    border: 1px solid rgba(239,68,68,.18); border-radius: var(--radius-sm);
    display: flex; align-items: center; justify-content: space-between; gap: 12px;
  }
  .sm-danger-info   { display: flex; flex-direction: column; gap: 2px; }
  .sm-danger-label  { font-size: .875rem; font-weight: 500; color: var(--red); }
  .sm-danger-sub    { font-size: .74rem; color: var(--text3); }
  .sm-btn-danger {
    flex-shrink: 0; background: rgba(239,68,68,.1); border: 1px solid rgba(239,68,68,.3);
    border-radius: 8px; padding: 7px 16px; color: var(--red);
    font-size: .8rem; font-weight: 600; cursor: pointer; transition: all .15s; white-space: nowrap;
  }
  .sm-btn-danger:hover    { background: rgba(239,68,68,.2); }
  .sm-btn-danger:disabled { opacity: .5; cursor: not-allowed; }

  /* Confirm overlay */
  .sm-confirm {
    position: absolute; inset: 0; background: rgba(0,0,0,.6);
    backdrop-filter: blur(4px); display: flex; align-items: center; justify-content: center;
    border-radius: var(--radius); z-index: 10; animation: smFadeIn .15s ease;
  }
  .sm-confirm-box {
    background: var(--surface2); border: 1px solid rgba(239,68,68,.3);
    border-radius: var(--radius-sm); padding: 24px; width: 300px;
    display: flex; flex-direction: column; gap: 16px;
    box-shadow: 0 8px 32px rgba(0,0,0,.5);
  }
  .sm-confirm-title { font-weight: 700; color: var(--text); font-size: .95rem; }
  .sm-confirm-body  { font-size: .82rem; color: var(--text2); line-height: 1.5; }
  .sm-confirm-btns  { display: flex; gap: 8px; justify-content: flex-end; }
  .sm-btn-cancel {
    background: var(--surface3); border: 1px solid var(--border); border-radius: 8px;
    padding: 7px 16px; color: var(--text2); font-size: .82rem; font-weight: 600;
    cursor: pointer; transition: all .15s;
  }
  .sm-btn-cancel:hover { background: var(--surface); color: var(--text); }

  /* Toast */
  .sm-toast {
    position: fixed; bottom: 28px; left: 50%; transform: translateX(-50%);
    background: var(--surface2); border: 1px solid var(--border);
    border-radius: 24px; padding: 10px 20px; font-size: .82rem; color: var(--text);
    box-shadow: 0 4px 20px rgba(0,0,0,.4); z-index: 9999;
    animation: smSlideUp .2s ease; white-space: nowrap;
  }
`;

function Toggle({ checked, onChange }) {
  return (
    <label className="sm-toggle">
      <input type="checkbox" checked={checked} onChange={e => onChange(e.target.checked)} />
      <span className="sm-toggle-track" />
    </label>
  );
}

export default function SettingsModal({ onClose, isDark, setIsDark, currentUser, onSettingsChange }) {
  // Initialize from currentUser — which is `{ ...user, ...parentSettings }` so always fresh
  const [notifSound,    setNotifSoundState]    = useState(currentUser?.notif_sound    ?? true);
  const [notifPreviews, setNotifPreviewsState] = useState(currentUser?.notif_previews ?? true);
  const [readReceipts,  setReadReceiptsState]  = useState(currentUser?.read_receipts  ?? true);

  // Enter to send: localStorage only (not DB)
  const [enterToSend, setEnterToSendState] = useState(() => {
    try { return localStorage.getItem("enterToSend") !== "false"; }
    catch { return true; }
  });

  const [saving,       setSaving]       = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [clearing,     setClearing]     = useState(false);
  const [toast,        setToast]        = useState(null);

  const saveTimer  = useRef(null);
  const toastTimer = useRef(null);

  const showToast = (msg) => {
    setToast(msg);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2800);
  };

  // Save a DB setting: update parent state immediately + debounce API call
  const saveToDb = (key, val) => {
    // Tell parent immediately → so re-open shows correct value without re-fetch
    onSettingsChange?.(key, val);

    setSaving(true);
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      api.patch("/users/me", { [key]: val })
        .then(() => setSaving(false))
        .catch((e) => {
          console.error("Settings save failed:", e);
          setSaving(false);
          showToast("❌ Failed to save. Please try again.");
        });
    }, 400);
  };

  const handleNotifSound = (v) => {
    setNotifSoundState(v);
    saveToDb("notif_sound", v);
  };
  const handleNotifPreviews = (v) => {
    setNotifPreviewsState(v);
    saveToDb("notif_previews", v);
  };
  const handleReadReceipts = (v) => {
    setReadReceiptsState(v);
    saveToDb("read_receipts", v);
  };

  const handleEnterToSend = (v) => {
    setEnterToSendState(v);
    try { localStorage.setItem("enterToSend", String(v)); } catch {}
    // Live-update MessageInput without page reload
    window.dispatchEvent(new StorageEvent("storage", {
      key: "enterToSend", newValue: String(v),
    }));
  };

  const handleClearHistory = async () => {
    setClearing(true);
    try {
      const res   = await api.delete("/users/me/messages");
      const count = res.data?.cleared ?? 0;
      setConfirmClear(false);
      showToast(`✅ Cleared ${count} message${count !== 1 ? "s" : ""} from your history.`);
    } catch (e) {
      setConfirmClear(false);
      showToast("❌ Failed to clear history. Please try again.");
      console.error(e);
    } finally {
      setClearing(false);
    }
  };

  return (
    <>
      <style>{S}</style>
      <div className="sm-backdrop" onClick={e => e.target === e.currentTarget && onClose()}>
        <div className="sm-modal">

          <div className="sm-header">
            <span className="sm-title">⚙️ Settings</span>
            <button className="sm-close" onClick={onClose}>✕</button>
          </div>

          <div className="sm-body">

            {/* Appearance */}
            <div>
              <div className="sm-section-label">Appearance</div>
              <div className="sm-rows">
                <div className="sm-row">
                  <div className="sm-row-info">
                    <span className="sm-row-label">Dark Mode</span>
                    <span className="sm-row-sub">Toggle between dark and light theme</span>
                  </div>
                  <Toggle checked={isDark} onChange={setIsDark} />
                </div>
              </div>
            </div>

            {/* Notifications */}
            <div>
              <div className="sm-section-label">Notifications</div>
              <div className="sm-rows">
                <div className="sm-row">
                  <div className="sm-row-info">
                    <span className="sm-row-label">Notification Sounds</span>
                    <span className="sm-row-sub">Play audio for new messages</span>
                  </div>
                  <Toggle checked={notifSound} onChange={handleNotifSound} />
                </div>
                <div className="sm-row">
                  <div className="sm-row-info">
                    <span className="sm-row-label">Message Previews</span>
                    <span className="sm-row-sub">Show message content in notifications</span>
                  </div>
                  <Toggle checked={notifPreviews} onChange={handleNotifPreviews} />
                </div>
              </div>
              <div className={`sm-saving${saving ? " visible" : ""}`}>Saving…</div>
            </div>

            {/* Chat Behavior */}
            <div>
              <div className="sm-section-label">Chat Behavior</div>
              <div className="sm-rows">
                <div className="sm-row">
                  <div className="sm-row-info">
                    <span className="sm-row-label">Read Receipts</span>
                    <span className="sm-row-sub">Let others see when you've read messages</span>
                  </div>
                  <Toggle checked={readReceipts} onChange={handleReadReceipts} />
                </div>
                <div className="sm-row">
                  <div className="sm-row-info">
                    <span className="sm-row-label">Enter to Send</span>
                    <span className="sm-row-sub">
                      {enterToSend
                        ? "Enter sends · Shift+Enter for new line"
                        : "Enter = new line · Ctrl+Enter sends"}
                    </span>
                  </div>
                  <Toggle checked={enterToSend} onChange={handleEnterToSend} />
                </div>
              </div>
            </div>

            {/* Account */}
            <div>
              <div className="sm-section-label">Account</div>
              <div className="sm-rows">
                <div className="sm-danger">
                  <div className="sm-danger-info">
                    <span className="sm-danger-label">Clear Chat History</span>
                    <span className="sm-danger-sub">Removes all your DM messages. Others keep their copy.</span>
                  </div>
                  <button
                    className="sm-btn-danger"
                    onClick={() => setConfirmClear(true)}
                    disabled={clearing}
                  >
                    {clearing ? "Clearing…" : "Clear History"}
                  </button>
                </div>
              </div>
            </div>

          </div>

          {/* Confirm overlay */}
          {confirmClear && (
            <div className="sm-confirm">
              <div className="sm-confirm-box">
                <div className="sm-confirm-title">🗑️ Clear all chat history?</div>
                <div className="sm-confirm-body">
                  This soft-deletes all your DM messages. The other person still keeps their copy.
                  This <strong>cannot be undone</strong>.
                </div>
                <div className="sm-confirm-btns">
                  <button className="sm-btn-cancel" onClick={() => setConfirmClear(false)} disabled={clearing}>
                    Cancel
                  </button>
                  <button className="sm-btn-danger" onClick={handleClearHistory} disabled={clearing}>
                    {clearing ? "Clearing…" : "Yes, clear it"}
                  </button>
                </div>
              </div>
            </div>
          )}

        </div>
      </div>

      {toast && <div className="sm-toast">{toast}</div>}
    </>
  );
}