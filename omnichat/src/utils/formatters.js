// ── Time ──────────────────────────────────────────────────────────────────────
// FIX: backend stores UTC timestamps. We must parse them correctly.
// If the string has no "Z" suffix, JS treats it as LOCAL time — wrong.
// Force UTC parsing by appending Z if missing.
function toLocalDate(isoString) {
  if (!isoString) return null;
  const s = isoString.endsWith("Z") || isoString.includes("+") ? isoString : isoString + "Z";
  return new Date(s);
}

export const formatTime = (isoString) => {
  if (!isoString) return "";
  const date = toLocalDate(isoString);
  if (!date || isNaN(date)) return "";
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
};

// ── Date ──────────────────────────────────────────────────────────────────────
export const formatDate = (isoString) => {
  if (!isoString) return "";
  const date = toLocalDate(isoString);
  if (!date || isNaN(date)) return "";
  const now = new Date();

  const isToday =
    date.getDate() === now.getDate() &&
    date.getMonth() === now.getMonth() &&
    date.getFullYear() === now.getFullYear();

  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const isYesterday =
    date.getDate() === yesterday.getDate() &&
    date.getMonth() === yesterday.getMonth() &&
    date.getFullYear() === yesterday.getFullYear();

  if (isToday) return "Today";
  if (isYesterday) return "Yesterday";

  return date.toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" });
};

// ── Smart timestamp for sidebar ───────────────────────────────────────────────
export const formatSmartTime = (isoString) => {
  if (!isoString) return "";
  const date = toLocalDate(isoString);
  if (!date || isNaN(date)) return "";
  const now = new Date();

  const isToday =
    date.getDate() === now.getDate() &&
    date.getMonth() === now.getMonth() &&
    date.getFullYear() === now.getFullYear();

  if (isToday) return formatTime(isoString);
  return formatDate(isoString);
};

// ── File size ─────────────────────────────────────────────────────────────────
export const formatFileSize = (bytes) => {
  if (!bytes || bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
};

// ── Truncate ──────────────────────────────────────────────────────────────────
export const truncate = (str, n = 40) => {
  if (!str) return "";
  return str.length > n ? str.slice(0, n) + "..." : str;
};

// ── Initials ──────────────────────────────────────────────────────────────────
export const getInitials = (name = "") => {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

// ── Gradient from name ────────────────────────────────────────────────────────
const GRADIENTS = [
  "linear-gradient(135deg, #fb923c, #f97316)",
  "linear-gradient(135deg, #a78bfa, #7c3aed)",
  "linear-gradient(135deg, #34d399, #059669)",
  "linear-gradient(135deg, #60a5fa, #2563eb)",
  "linear-gradient(135deg, #f472b6, #db2777)",
  "linear-gradient(135deg, #fbbf24, #d97706)",
  "linear-gradient(135deg, #2dd4bf, #0d9488)",
  "linear-gradient(135deg, #f87171, #dc2626)",
];

export const getAvatarGradient = (name = "") => {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  return GRADIENTS[Math.abs(hash) % GRADIENTS.length];
};

// ── Message preview ───────────────────────────────────────────────────────────
export const getMsgPreview = (msg) => {
  if (!msg) return "";
  if (msg.is_deleted) return "🚫 Message deleted";
  if (msg.msg_type === "image") return "📷 Photo";
  if (msg.msg_type === "file")  return "📎 File";
  if (msg.msg_type === "audio") return "🎵 Voice message";
  if (msg.msg_type === "video") return "🎬 Video";
  return truncate(msg.content || "", 45);
};