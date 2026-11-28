export default function LoadingSpinner({ label = "Loading…" }) {
  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        color: "var(--color-text-muted)",
        fontSize: 14,
      }}
    >
      {label}
    </div>
  );
}
