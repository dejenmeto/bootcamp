export default function LearningProgressBar({
  percent = 0,
  height = 6,
  showLabel = false,
}) {
  const safe = Math.max(0, Math.min(100, Number(percent) || 0));
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
      <div
        style={{
          flex: 1,
          height,
          background: "var(--color-border)",
          borderRadius: 999,
          overflow: "hidden",
        }}
      >
        <div
          style={{
            width: `${safe}%`,
            height: "100%",
            background:
              safe === 100 ? "var(--color-success)" : "var(--color-primary)",
            transition: "width 0.3s ease",
          }}
        />
      </div>
      {showLabel && (
        <span
          style={{
            fontSize: 11,
            color: "var(--color-text-muted)",
            minWidth: 34,
            textAlign: "right",
          }}
        >
          {Math.round(safe)}%
        </span>
      )}
    </div>
  );
}
