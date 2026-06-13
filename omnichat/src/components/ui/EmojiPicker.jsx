import { useEffect, useRef } from "react";

const EMOJIS = [
  "❤️", "😂", "👍", "🔥", "😮", "😢", "🎉", "👀",
  "✅", "💯", "🙏", "😎", "🥹", "😅", "🤣", "💀",
  "🫶", "🤝", "👏", "🚀", "⚡", "🌟", "💬", "🎯",
];

const EmojiPicker = ({ onSelect, onClose, style = {} }) => {
  const ref = useRef(null);

  // Close on outside click
  useEffect(() => {
    const handler = (e) => {
      if (ref.current && !ref.current.contains(e.target)) {
        onClose?.();
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [onClose]);

  // Close on Escape
  useEffect(() => {
    const handler = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [onClose]);

  return (
    <div
      ref={ref}
      style={{
        position: "absolute",
        zIndex: 1000,
        bottom: "100%",
        left: 0,
        marginBottom: 8,
        background: "var(--surface2, #1e1b22)",
        border: "1px solid var(--border, #2a2730)",
        borderRadius: 12,
        padding: 10,
        display: "grid",
        gridTemplateColumns: "repeat(8, 1fr)",
        gap: 4,
        boxShadow: "0 8px 32px rgba(0,0,0,0.4)",
        ...style,
      }}
    >
      {EMOJIS.map((emoji) => (
        <button
          key={emoji}
          onClick={() => {
            onSelect?.(emoji);
            onClose?.();
          }}
          title={emoji}
          style={{
            background: "none",
            border: "none",
            cursor: "pointer",
            fontSize: 20,
            padding: "4px 6px",
            borderRadius: 6,
            lineHeight: 1,
            transition: "background 0.15s",
          }}
          onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(255,255,255,0.08)")}
          onMouseLeave={(e) => (e.currentTarget.style.background = "none")}
        >
          {emoji}
        </button>
      ))}
    </div>
  );
};

export default EmojiPicker;