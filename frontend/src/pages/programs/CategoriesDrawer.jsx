import { useEffect, useState } from "react";
import { categoryService } from "../../services/program.service.js";
import "./ProgramModal.css";

export default function CategoriesDrawer({ onClose }) {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [newName, setNewName] = useState("");
  const [newCode, setNewCode] = useState("");
  const [creating, setCreating] = useState(false);

  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState("");
  const [editCode, setEditCode] = useState("");

  async function load() {
    setLoading(true);
    setError(null);
    try {
      setCategories(await categoryService.list());
    } catch (err) {
      setError(err.message ?? "Failed to load categories");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function create(e) {
    e.preventDefault();
    if (!newName.trim() || !newCode.trim()) return;
    setCreating(true);
    setError(null);
    try {
      await categoryService.create({
        name: newName.trim(),
        code: newCode.trim(),
      });
      setNewName("");
      setNewCode("");
      await load();
    } catch (err) {
      setError(err.message ?? "Failed to create");
    } finally {
      setCreating(false);
    }
  }

  function startEdit(cat) {
    setEditingId(cat.id);
    setEditName(cat.name);
    setEditCode(cat.code);
  }

  async function saveEdit(id) {
    setError(null);
    try {
      await categoryService.update(id, {
        name: editName.trim(),
        code: editCode.trim(),
      });
      setEditingId(null);
      await load();
    } catch (err) {
      setError(err.message ?? "Failed to update");
    }
  }

  async function remove(cat) {
    if (!confirm(`Delete category "${cat.name}"?`)) return;
    setError(null);
    try {
      await categoryService.delete(cat.id);
      await load();
    } catch (err) {
      setError(err.message ?? "Failed to delete");
    }
  }

  return (
    <div className="pdrawer-backdrop" onClick={onClose}>
      <div className="pdrawer" onClick={(e) => e.stopPropagation()}>
        <div className="pdrawer-header">
          <h2 className="pmodal-title">Categories</h2>
          <button className="pmodal-close" onClick={onClose} aria-label="Close">
            ×
          </button>
        </div>

        <div className="pdrawer-body">
          {error && <div className="pmodal-error">{error}</div>}

          {loading ? (
            <div className="pdrawer-empty">Loading…</div>
          ) : categories.length === 0 ? (
            <div className="pdrawer-empty">
              No categories yet. Add one below.
            </div>
          ) : (
            categories.map((c) => (
              <div key={c.id} className="pdrawer-cat-row">
                {editingId === c.id ? (
                  <div style={{ flex: 1, display: "grid", gap: 6 }}>
                    <input
                      className="form-input"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                    />
                    <input
                      className="form-input"
                      value={editCode}
                      onChange={(e) => setEditCode(e.target.value)}
                    />
                    <div style={{ display: "flex", gap: 6 }}>
                      <button
                        type="button"
                        className="pdrawer-cat-btn"
                        onClick={() => saveEdit(c.id)}
                      >
                        Save
                      </button>
                      <button
                        type="button"
                        className="pdrawer-cat-btn"
                        onClick={() => setEditingId(null)}
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div style={{ flex: 1 }}>
                      <div className="pdrawer-cat-name">{c.name}</div>
                      <div className="pdrawer-cat-meta">
                        {c.code} · {c.program_count} program
                        {c.program_count === 1 ? "" : "s"}
                      </div>
                    </div>
                    <div className="pdrawer-cat-actions">
                      <button
                        type="button"
                        className="pdrawer-cat-btn"
                        onClick={() => startEdit(c)}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="pdrawer-cat-btn pdrawer-cat-btn--danger"
                        onClick={() => remove(c)}
                      >
                        Delete
                      </button>
                    </div>
                  </>
                )}
              </div>
            ))
          )}

          <form onSubmit={create} className="pdrawer-add">
            <div
              style={{
                fontSize: 12,
                fontWeight: 600,
                textTransform: "uppercase",
                color: "var(--color-text-muted)",
                marginBottom: 4,
              }}
            >
              Add category
            </div>
            <input
              className="form-input"
              placeholder="Name (e.g. Development)"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              disabled={creating}
            />
            <input
              className="form-input"
              placeholder="Code (e.g. dev)"
              value={newCode}
              onChange={(e) => setNewCode(e.target.value)}
              disabled={creating}
              pattern="[A-Za-z0-9_\-]+"
            />
            <button
              type="submit"
              className="pmodal-btn pmodal-btn--primary"
              disabled={creating || !newName.trim() || !newCode.trim()}
            >
              {creating ? "Adding…" : "Add category"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
