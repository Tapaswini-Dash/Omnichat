const Badge = ({ count = 0, color = "amber", max = 99 }) => {
  if (!count || count <= 0) return null;

  const colors = {
    amber: { bg: "#fb923c", text: "#fff" },
    red: { bg: "#ef4444", text: "#fff" },
    green: { bg: "#22c55e", text: "#fff" },
    blue: { bg: "#3b82f6", text: "#fff" },
    violet: { bg: "#8b5cf6", text: "#fff" },
    teal: { bg: "#14b8a6", text: "#fff" },
  };

  const { bg, text } = colors[color] || colors.amber;
  const display = count > max ? `${max}+` : String(count);

  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        minWidth: display.length > 2 ? 22 : 18,
        height: 18,
        padding: "0 5px",
        borderRadius: 999,
        background: bg,
        color: text,
        fontSize: 11,
        fontWeight: 700,
        fontFamily: "Instrument Sans, sans-serif",
        lineHeight: 1,
        letterSpacing: "0.02em",
      }}
    >
      {display}
    </span>
  );
};

export default Badge;