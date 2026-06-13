import { useState, useRef, useEffect, useCallback } from "react";
import { useSocket } from "../../context/SocketContext";
import { uploadFile } from "../../utils/api";
import EmojiPicker from "emoji-picker-react";
const S = `
  .mi-root {
    border-top: 1px solid var(--border);
    background: var(--surface);
    padding: 10px 16px;
    flex-shrink: 0;
    z-index: 5;
  }
  .mi-reply {
    display: flex; align-items: center; gap: 8px;
    background: rgba(251,146,60,0.06);
    border: 1px solid rgba(251,146,60,0.2);
    border-radius: 8px; padding: 6px 10px; margin-bottom: 8px;
    font-size: 0.78rem; color: rgba(245,240,255,0.6);
  }
  .mi-reply-label { color: #fb923c; font-weight: 600; margin-right: 4px; }
  .mi-reply-text  { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .mi-reply-close {
    background: none; border: none; cursor: pointer;
    color: rgba(245,240,255,0.4); font-size: 1rem; padding: 0 4px; line-height: 1;
  }
  .mi-reply-close:hover { color: #f87171; }
  .mi-row {
    display: flex; align-items: flex-end; gap: 8px;
    background: var(--surface2); border: 1.5px solid var(--border);
    border-radius: 14px; padding: 6px 8px; transition: border-color 0.2s;
  }
  .mi-row:focus-within { border-color: rgba(251,146,60,0.4); }
  .mi-attach-btn {
    width: 32px; height: 32px; border-radius: 8px;
    background: none; border: none; color: rgba(245,240,255,0.4);
    font-size: 1.3rem; cursor: pointer;
    display: flex; align-items: center; justify-content: center;
    transition: all 0.15s; flex-shrink: 0; line-height: 1;
  }
  .mi-attach-btn:hover { background: rgba(251,146,60,0.1); color: #fb923c; }
  .mi-textarea {
    flex: 1; background: none; border: none; outline: none; resize: none;
    color: var(--text); font-size: 0.88rem; font-family: 'Instrument Sans', sans-serif;
    line-height: 1.5; max-height: 140px; min-height: 24px;
    overflow-y: auto; padding: 4px 0;
    scrollbar-width: thin; scrollbar-color: rgba(251,146,60,0.2) transparent;
  }
  .mi-textarea::placeholder { color: rgba(245,240,255,0.25); }
  .mi-actions { display: flex; align-items: center; gap: 4px; flex-shrink: 0; }
  .mi-icon-btn {
    width: 32px; height: 32px; border-radius: 8px;
    background: none; border: none; color: rgba(245,240,255,0.4);
    font-size: 1.1rem; cursor: pointer;
    display: flex; align-items: center; justify-content: center;
    transition: all 0.15s; flex-shrink: 0;
  }
  .mi-icon-btn:hover { background: rgba(251,146,60,0.1); color: #fb923c; }
  .mi-send {
    width: 36px; height: 36px; border-radius: 10px;
    background: linear-gradient(135deg, #fb923c, #f97316);
    border: none; color: #fff; font-size: 1rem; cursor: pointer;
    display: flex; align-items: center; justify-content: center;
    transition: all 0.15s; flex-shrink: 0;
    box-shadow: 0 2px 8px rgba(251,146,60,0.3);
  }
  .mi-send:hover { transform: scale(1.06); box-shadow: 0 3px 14px rgba(251,146,60,0.45); }
  .mi-send:disabled { opacity: 0.4; cursor: not-allowed; transform: none; }
  .mi-hint {
    font-size: 0.68rem; color: var(--text3); text-align: right;
    padding: 3px 4px 0; user-select: none; letter-spacing: 0.01em;
  }
  .mi-attach-menu {
    position: absolute; bottom: calc(100% + 8px); left: 0;
    background: #1e1b26; border: 1px solid rgba(255,255,255,0.1);
    border-radius: 12px; padding: 6px;
    box-shadow: 0 8px 32px rgba(0,0,0,0.5);
    display: flex; flex-direction: column; gap: 2px;
    z-index: 100; min-width: 150px; animation: miMenuIn 0.15s ease;
  }
  @keyframes miMenuIn {
    from { opacity: 0; transform: translateY(6px); }
    to   { opacity: 1; transform: translateY(0); }
  }
  .mi-attach-item {
    display: flex; align-items: center; gap: 10px;
    padding: 8px 12px; border-radius: 8px;
    background: none; border: none; color: rgba(245,240,255,0.75);
    cursor: pointer; font-size: 0.82rem; font-family: inherit;
    text-align: left; transition: background 0.12s;
  }
  .mi-attach-item:hover { background: rgba(251,146,60,0.1); color: #fb923c; }
  .mi-recording {
    display: flex; align-items: center; gap: 8px;
    flex: 1; color: #f87171; font-size: 0.85rem;
  }
  .mi-rec-dot {
    width: 8px; height: 8px; border-radius: 50%;
    background: #f87171; animation: recPulse 1s ease-in-out infinite;
  }
  @keyframes recPulse { 0%,100% { opacity: 1; } 50% { opacity: 0.3; } }
`;

export default function MessageInput({
  roomId, replyTo, onReplyCancel, onMessageSent, placeholder,
  currentUser,   // ← now accepted so sender_id is always correct
}) {
  const { emitMessage, emitTyping } = useSocket();

  const [text, setText]             = useState("");
  const [showEmoji, setShowEmoji]   = useState(false);
  const [showAttach, setShowAttach] = useState(false);
  const [uploading, setUploading]   = useState(false);
  const [recording, setRecording]   = useState(false);
  const [recSeconds, setRecSeconds] = useState(0);

  const [enterToSend, setEnterToSend] = useState(() => {
    try { return localStorage.getItem("enterToSend") !== "false"; }
    catch { return true; }
  });
  useEffect(() => {
    const handler = (e) => {
      if (e.key === "enterToSend") setEnterToSend(e.newValue !== "false");
    };
    window.addEventListener("storage", handler);
    return () => window.removeEventListener("storage", handler);
  }, []);

  const textareaRef  = useRef(null);
  const fileInputRef = useRef(null);
  const mediaRef     = useRef(null);
  const typingTimer  = useRef(null);
  const recTimer     = useRef(null);
  const rootRef      = useRef(null);

  // Auto-resize textarea
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "24px";
    el.style.height = Math.min(el.scrollHeight, 140) + "px";
  }, [text]);

  // Close menus on outside click
  useEffect(() => {
    const handler = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) {
        setShowEmoji(false); setShowAttach(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const handleTyping = () => {
    if (!roomId) return;
    emitTyping?.(String(roomId), true);
    clearTimeout(typingTimer.current);
    typingTimer.current = setTimeout(() => emitTyping?.(String(roomId), false), 1500);
  };

  // ── Builds a complete optimistic message with correct sender_id ─────────────
  const makeOptimistic = (extra) => ({
    room_id:       String(roomId),
    reply_to_id:   replyTo?.msg_id || null,
    optimistic_id: `opt_${Date.now()}`,
    timestamp:     new Date().toISOString(),
    sender_id:     currentUser?.user_id ?? null,   // ← always set correctly
    ...extra,
  });

  // ── Text send ───────────────────────────────────────────────────────────────
  const handleSend = useCallback(() => {
    const content = text.trim();
    if (!content || !roomId) return;

    const optimistic = makeOptimistic({ content, msg_type: "text" });
    onMessageSent?.(optimistic);

    emitMessage?.({
      room_id:       String(roomId),
      content,
      msg_type:      "text",
      reply_to_id:   replyTo?.msg_id || null,
      optimistic_id: optimistic.optimistic_id,
    });

    setText("");
    onReplyCancel?.();
    emitTyping?.(String(roomId), false);
    clearTimeout(typingTimer.current);
    setTimeout(() => textareaRef.current?.focus(), 50);
  }, [text, roomId, replyTo, currentUser, emitMessage, emitTyping, onMessageSent, onReplyCancel]);

  const handleKeyDown = (e) => {
    if (e.key === "Enter") {
      if (enterToSend && !e.shiftKey) { e.preventDefault(); handleSend(); }
      else if (!enterToSend && e.ctrlKey) { e.preventDefault(); handleSend(); }
    }
  };

  // ── File upload ─────────────────────────────────────────────────────────────
  const handleFileSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !roomId) return;
    setUploading(true); setShowAttach(false);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await uploadFile(fd);
      const { file_url, file_type } = res.data;
      const msgType = file_type?.startsWith("image/") ? "image" : "file";

      const optimistic = makeOptimistic({ content: file.name, msg_type: msgType, file_url });
      onMessageSent?.(optimistic);
      emitMessage?.({
        room_id:       String(roomId),
        content:       file.name,
        msg_type:      msgType,
        file_url,
        reply_to_id:   replyTo?.msg_id || null,
        optimistic_id: optimistic.optimistic_id,
      });
      onReplyCancel?.();
    } catch (err) {
      console.error("Upload failed:", err);
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  // ── Voice recording ─────────────────────────────────────────────────────────
  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr     = new MediaRecorder(stream);
      const chunks = [];
      mr.ondataavailable = e => chunks.push(e.data);
      mr.onstop = async () => {
        const blob = new Blob(chunks, { type: "audio/webm" });
        const file = new File([blob], `voice_${Date.now()}.webm`, { type: "audio/webm" });
        const fd   = new FormData();
        fd.append("file", file);
        try {
          const res = await uploadFile(fd);
          const optimistic = makeOptimistic({
            content:  "🎵 Voice message",
            msg_type: "audio",
            file_url: res.data.file_url,
          });
          onMessageSent?.(optimistic);
          emitMessage?.({
            room_id:       String(roomId),
            content:       "🎵 Voice message",
            msg_type:      "audio",
            file_url:      res.data.file_url,
            reply_to_id:   replyTo?.msg_id || null,
            optimistic_id: optimistic.optimistic_id,
          });
        } catch {}
        stream.getTracks().forEach(t => t.stop());
      };
      mr.start();
      mediaRef.current = mr;
      setRecording(true); setRecSeconds(0);
      recTimer.current = setInterval(() => setRecSeconds(s => s + 1), 1000);
    } catch {}
  };

  const stopRecording = () => {
    mediaRef.current?.stop();
    clearInterval(recTimer.current);
    setRecording(false); setRecSeconds(0);
  };

  const sendHint = enterToSend
    ? "Enter to send  ·  Shift+Enter for new line"
    : "Ctrl+Enter to send  ·  Enter for new line";

  return (
    <>
      <style>{S}</style>
      <div className="mi-root" ref={rootRef} style={{ position: "relative" }}>

        {replyTo && (
          <div className="mi-reply">
            <span className="mi-reply-label">↩ Reply</span>
            <span className="mi-reply-text">{replyTo.content || "attachment"}</span>
            <button className="mi-reply-close" onClick={onReplyCancel}>✕</button>
          </div>
        )}

        <input
          ref={fileInputRef}
          type="file"
          style={{ display: "none" }}
          accept="image/*,application/pdf,audio/*,video/*,.doc,.docx,.xls,.xlsx,.txt"
          onChange={handleFileSelect}
        />

{showEmoji && (
  <div style={{ position: "absolute", bottom: "calc(100% + 8px)", right: 0, zIndex: 100 }}>
    <EmojiPicker
      theme="dark"
      onEmojiClick={(emojiData) => {
        setText(t => t + emojiData.emoji);
        setShowEmoji(false);
        textareaRef.current?.focus();
      }}
      width={320}
      height={400}
      searchDisabled={false}
      skinTonesDisabled
      previewConfig={{ showPreview: false }}
    />
  </div>
)}

        {showAttach && (
          <div className="mi-attach-menu">
            <button className="mi-attach-item" onClick={() => { fileInputRef.current.accept = "image/*"; fileInputRef.current.click(); }}>
              🖼️ Photo / Video
            </button>
            <button className="mi-attach-item" onClick={() => { fileInputRef.current.accept = ".pdf,.doc,.docx,.xls,.xlsx,.txt"; fileInputRef.current.click(); }}>
              📄 Document
            </button>
            <button className="mi-attach-item" onClick={() => { fileInputRef.current.accept = "audio/*"; fileInputRef.current.click(); }}>
              🎵 Audio file
            </button>
          </div>
        )}

        <div className="mi-row">
          <button
            className="mi-attach-btn"
            onClick={() => { setShowAttach(v => !v); setShowEmoji(false); }}
            title="Attach file"
            disabled={uploading || recording}
          >
            {uploading ? "⏳" : "+"}
          </button>

          {recording ? (
            <div className="mi-recording">
              <div className="mi-rec-dot" />
              <span>Recording… {recSeconds}s</span>
            </div>
          ) : (
            <textarea
              ref={textareaRef}
              className="mi-textarea"
              value={text}
              onChange={e => { setText(e.target.value); handleTyping(); }}
              onKeyDown={handleKeyDown}
              placeholder={placeholder || "Type a message…"}
              rows={1}
              disabled={uploading}
            />
          )}

          <div className="mi-actions">
            <button className="mi-icon-btn" onClick={() => { setShowEmoji(v => !v); setShowAttach(false); }} title="Emoji" disabled={recording}>😊</button>
            <button
              className="mi-icon-btn"
              onMouseDown={startRecording} onMouseUp={stopRecording}
              onTouchStart={startRecording} onTouchEnd={stopRecording}
              title="Hold to record voice"
              style={recording ? { color: "#f87171" } : {}}
            >🎙️</button>
            <button
              className="mi-send"
              onClick={handleSend}
              disabled={!text.trim() || uploading}
              title={enterToSend ? "Send (Enter)" : "Send (Ctrl+Enter)"}
            >➤</button>
          </div>
        </div>

        {!recording && <div className="mi-hint">{sendHint}</div>}
      </div>
    </>
  );
}