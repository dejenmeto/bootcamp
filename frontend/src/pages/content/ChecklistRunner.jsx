import { useEffect, useState } from "react";
import { checklistService } from "../../services/checklist.service.js";

export default function ChecklistRunner({ batchId, checklistId }) {
  const [checklist, setChecklist] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [toggling, setToggling] = useState(null);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const data = await checklistService.getForStudent(batchId, checklistId);
      setChecklist(data);
    } catch (err) {
      setError(err.message ?? "Failed to load checklist");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, [batchId, checklistId]);

  async function toggleItem(itemId, current) {
    setToggling(itemId);
    try {
      await checklistService.toggleItem(batchId, checklistId, itemId, !current);
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setToggling(null);
    }
  }

  if (loading)
    return (
      <div
        style={{ padding: 16, color: "var(--color-text-muted)", fontSize: 13 }}
      >
        Loading checklist…
      </div>
    );
  if (error)
    return (
      <div style={{ padding: 16, color: "var(--color-danger)", fontSize: 13 }}>
        {error}
      </div>
    );
  if (!checklist) return null;

  const percent = checklist.progress_percent ?? 0;
  const isComplete = percent === 100;

  return (
    <div
      style={{
        background: "var(--color-surface)",
        border: "1px solid var(--color-border)",
        borderRadius: "var(--radius-md)",
        padding: 16,
      }}
    >
      <div style={{ marginBottom: 12 }}>
        <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 4 }}>
          {checklist.title}
        </div>
        {checklist.description && (
          <div
            style={{
              fontSize: 12,
              color: "var(--color-text-muted)",
              marginBottom: 8,
            }}
          >
            {checklist.description}
          </div>
        )}

        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <div
            style={{
              flex: 1,
              height: 6,
              background: "var(--color-border)",
              borderRadius: 999,
              overflow: "hidden",
            }}
          >
            <div
              style={{
                width: `${percent}%`,
                height: "100%",
                background: isComplete
                  ? "var(--color-success)"
                  : "var(--color-primary)",
                transition: "width 0.3s ease",
              }}
            />
          </div>
          <span
            style={{
              fontSize: 11,
              color: "var(--color-text-muted)",
              minWidth: 34,
              textAlign: "right",
            }}
          >
            {percent}%
          </span>
        </div>

        {isComplete && (
          <div
            style={{
              marginTop: 8,
              padding: "6px 10px",
              background: "var(--color-success-soft)",
              color: "var(--color-success)",
              borderRadius: 4,
              fontSize: 12,
              fontWeight: 500,
            }}
          >
            ✓ All required items complete
          </div>
        )}
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        {checklist.items.map((item) => (
          <label
            key={item.id}
            style={{
              display: "flex",
              alignItems: "flex-start",
              gap: 10,
              padding: "8px 10px",
              borderRadius: 4,
              cursor: toggling === item.id ? "wait" : "pointer",
              background: item.is_completed
                ? "var(--color-success-soft)"
                : "transparent",
              transition: "background 0.15s ease",
            }}
          >
            <input
              type="checkbox"
              checked={item.is_completed}
              onChange={() => toggleItem(item.id, item.is_completed)}
              disabled={toggling === item.id}
              style={{ marginTop: 3 }}
            />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div
                style={{
                  fontSize: 14,
                  color: item.is_completed
                    ? "var(--color-text-muted)"
                    : "var(--color-text)",
                  textDecoration: item.is_completed ? "line-through" : "none",
                }}
              >
                {item.title}
                {!item.is_required && (
                  <span
                    style={{
                      color: "var(--color-text-subtle)",
                      fontSize: 11,
                      marginLeft: 6,
                    }}
                  >
                    (optional)
                  </span>
                )}
              </div>
              {item.description && (
                <div
                  style={{
                    fontSize: 12,
                    color: "var(--color-text-muted)",
                    marginTop: 2,
                  }}
                >
                  {item.description}
                </div>
              )}
            </div>
          </label>
        ))}
      </div>
    </div>
  );
}
