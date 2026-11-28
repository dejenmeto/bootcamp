import { useEffect, useState } from "react";
import {
  programService,
  categoryService,
} from "../../services/program.service.js";
import ProgramFormModal from "./ProgramFormModal.jsx";
import CategoriesDrawer from "./CategoriesDrawer.jsx";
import FeeStructureModal from "../finance/FeeStructureModal.jsx";
import "./Programs.css";

const STATUS_OPTIONS = ["", "draft", "published", "paused", "archived"];

const DELIVERY_LABELS = {
  online: "Online",
  in_person: "In-person",
  hybrid: "Hybrid",
  self_paced: "Self-paced",
};

export default function Programs() {
  const [programs, setPrograms] = useState([]);
  const [categories, setCategories] = useState([]);
  const [meta, setMeta] = useState({ page: 1, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [page, setPage] = useState(1);

  const [showForm, setShowForm] = useState(false);
  const [editingProgram, setEditingProgram] = useState(null);
  const [showCategories, setShowCategories] = useState(false);
  const [feeProgram, setFeeProgram] = useState(null);

  useEffect(() => {
    const t = setTimeout(() => {
      setSearch(searchInput);
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  async function loadCategories() {
    try {
      setCategories(await categoryService.list());
    } catch {
      /* ignore */
    }
  }

  useEffect(() => {
    loadCategories();
  }, []);

  async function loadPrograms() {
    setLoading(true);
    setError(null);
    try {
      const result = await programService.list({
        search: search || undefined,
        status: status || undefined,
        categoryId: categoryId || undefined,
        page,
        limit: 20,
      });
      setPrograms(result.data);
      setMeta(result.meta ?? { page: 1, total: 0, totalPages: 1 });
    } catch (err) {
      setError(err.message ?? "Failed to load programs");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadPrograms();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, status, categoryId, page]);

  function refresh() {
    loadPrograms();
    loadCategories();
  }

  async function changeStatus(program, newStatus) {
    setError(null);
    setSuccess(null);
    try {
      await programService.setStatus(program.id, newStatus);
      setSuccess(`Program marked as ${newStatus}.`);
      refresh();
    } catch (err) {
      setError(err.message ?? "Failed to change status");
    }
  }

  async function remove(program) {
    if (!confirm(`Delete program "${program.name}"? This cannot be undone.`))
      return;
    setError(null);
    setSuccess(null);
    try {
      await programService.delete(program.id);
      setSuccess("Program deleted.");
      refresh();
    } catch (err) {
      setError(err.message ?? "Failed to delete");
    }
  }

  function openApplyPage(programCode) {
    window.open(`/apply/${programCode}`, "_blank");
  }

  const empty = !loading && programs.length === 0;

  return (
    <div className="programs-page">
      <div className="programs-container">
        <header className="programs-header">
          <div>
            <h1 className="programs-title">Programs</h1>
            <p className="programs-subtitle">
              Define the tracks you teach — curriculum and batches attach here.
            </p>
          </div>
          <div className="programs-header-actions">
            <button
              className="btn programs-btn-secondary"
              onClick={() => setShowCategories(true)}
            >
              Manage categories
            </button>
            <button
              className="btn btn-primary"
              onClick={() => {
                setEditingProgram(null);
                setShowForm(true);
              }}
            >
              + New program
            </button>
          </div>
        </header>

        {error && (
          <div className="programs-alert programs-alert--error">{error}</div>
        )}
        {success && (
          <div className="programs-alert programs-alert--success">
            {success}
          </div>
        )}

        <div className="programs-filters">
          <div className="programs-filter-group">
            <label className="programs-filter-label" htmlFor="search">
              Search
            </label>
            <input
              id="search"
              className="form-input"
              type="search"
              placeholder="Program name or code…"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
          </div>
          <div className="programs-filter-group">
            <label className="programs-filter-label" htmlFor="status">
              Status
            </label>
            <select
              id="status"
              className="form-input"
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
              }}
            >
              {STATUS_OPTIONS.map((s) => (
                <option key={s || "all"} value={s}>
                  {s ? s : "All statuses"}
                </option>
              ))}
            </select>
          </div>
          <div className="programs-filter-group">
            <label className="programs-filter-label" htmlFor="category">
              Category
            </label>
            <select
              id="category"
              className="form-input"
              value={categoryId}
              onChange={(e) => {
                setCategoryId(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="programs-table-wrap">
          {loading ? (
            <div className="programs-empty">Loading programs…</div>
          ) : empty ? (
            <div className="programs-empty">
              No programs match your filters.
            </div>
          ) : (
            <>
              <table className="programs-table">
                <thead>
                  <tr>
                    <th>Program</th>
                    <th>Categories</th>
                    <th>Duration</th>
                    <th>Delivery</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {programs.map((p) => (
                    <tr key={p.id}>
                      <td>
                        <div className="programs-name">{p.name}</div>
                        <div className="programs-code">{p.code}</div>
                      </td>
                      <td>
                        {p.categories.length === 0 ? (
                          <span className="programs-meta">—</span>
                        ) : (
                          p.categories.map((c) => (
                            <span
                              key={c.id}
                              className="programs-badge programs-badge--category"
                            >
                              {c.name}
                            </span>
                          ))
                        )}
                      </td>
                      <td className="programs-meta">
                        {p.duration_weeks ? `${p.duration_weeks} wk` : "—"}
                      </td>
                      <td className="programs-meta">
                        {DELIVERY_LABELS[p.delivery_mode] ?? p.delivery_mode}
                      </td>
                      <td>
                        <span
                          className={`programs-status programs-status--${p.status}`}
                        >
                          <span className="programs-status-dot" />
                          {p.status}
                        </span>
                      </td>
                      <td>
                        <div
                          style={{ display: "flex", gap: 4, flexWrap: "wrap" }}
                        >
                          <button
                            className="pdrawer-cat-btn"
                            onClick={() => {
                              setEditingProgram(p);
                              setShowForm(true);
                            }}
                          >
                            Edit
                          </button>

                          <button
                            className="pdrawer-cat-btn"
                            onClick={() => setFeeProgram(p)}
                          >
                            Fees
                          </button>

                          {p.status === "published" && (
                            <button
                              className="pdrawer-cat-btn"
                              style={{
                                color: "var(--color-primary)",
                                borderColor: "rgba(30, 64, 175, 0.35)",
                              }}
                              onClick={() => openApplyPage(p.code)}
                              title="Open public apply page in a new tab"
                            >
                              Apply ↗
                            </button>
                          )}

                          {p.status !== "published" && (
                            <button
                              className="pdrawer-cat-btn"
                              onClick={() => changeStatus(p, "published")}
                            >
                              Publish
                            </button>
                          )}

                          {p.status === "published" && (
                            <button
                              className="pdrawer-cat-btn"
                              onClick={() => changeStatus(p, "archived")}
                            >
                              Archive
                            </button>
                          )}

                          {p.status !== "published" && (
                            <button
                              className="pdrawer-cat-btn pdrawer-cat-btn--danger"
                              onClick={() => remove(p)}
                            >
                              Delete
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="programs-cards">
                {programs.map((p) => (
                  <div key={p.id} className="programs-card">
                    <div className="programs-card-header">
                      <div>
                        <div className="programs-name">{p.name}</div>
                        <div className="programs-code">{p.code}</div>
                      </div>
                      <span
                        className={`programs-status programs-status--${p.status}`}
                      >
                        <span className="programs-status-dot" />
                        {p.status}
                      </span>
                    </div>
                    <div className="programs-card-meta">
                      {p.categories.map((c) => (
                        <span
                          key={c.id}
                          className="programs-badge programs-badge--category"
                        >
                          {c.name}
                        </span>
                      ))}
                      <span className="programs-meta">
                        {p.duration_weeks ? `${p.duration_weeks} wk` : "—"} ·{" "}
                        {DELIVERY_LABELS[p.delivery_mode] ?? p.delivery_mode}
                      </span>
                    </div>
                    <div
                      style={{
                        display: "flex",
                        gap: 4,
                        marginTop: 12,
                        flexWrap: "wrap",
                      }}
                    >
                      <button
                        className="pdrawer-cat-btn"
                        onClick={() => {
                          setEditingProgram(p);
                          setShowForm(true);
                        }}
                      >
                        Edit
                      </button>

                      <button
                        className="pdrawer-cat-btn"
                        onClick={() => setFeeProgram(p)}
                      >
                        Fees
                      </button>

                      {p.status === "published" && (
                        <button
                          className="pdrawer-cat-btn"
                          style={{
                            color: "var(--color-primary)",
                            borderColor: "rgba(30, 64, 175, 0.35)",
                          }}
                          onClick={() => openApplyPage(p.code)}
                        >
                          Apply ↗
                        </button>
                      )}

                      {p.status !== "published" && (
                        <button
                          className="pdrawer-cat-btn"
                          onClick={() => changeStatus(p, "published")}
                        >
                          Publish
                        </button>
                      )}

                      {p.status === "published" && (
                        <button
                          className="pdrawer-cat-btn"
                          onClick={() => changeStatus(p, "archived")}
                        >
                          Archive
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              <div className="programs-pagination">
                <span>
                  Page {meta.page} of {meta.totalPages} · {meta.total} total
                </span>
                <div className="programs-pagination-buttons">
                  <button
                    className="programs-pagination-btn"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    Previous
                  </button>
                  <button
                    className="programs-pagination-btn"
                    disabled={page >= meta.totalPages}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    Next
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {showForm && (
        <ProgramFormModal
          program={editingProgram}
          onClose={() => {
            setShowForm(false);
            setEditingProgram(null);
          }}
          onSaved={() => {
            setShowForm(false);
            setEditingProgram(null);
            setSuccess(
              editingProgram ? "Program updated." : "Program created.",
            );
            refresh();
          }}
        />
      )}

      {showCategories && (
        <CategoriesDrawer
          onClose={() => {
            setShowCategories(false);
            loadCategories();
            loadPrograms();
          }}
        />
      )}

      {feeProgram && (
        <FeeStructureModal
          programId={feeProgram.id}
          programName={feeProgram.name}
          onClose={() => setFeeProgram(null)}
          onSaved={() => {}}
        />
      )}
    </div>
  );
}
