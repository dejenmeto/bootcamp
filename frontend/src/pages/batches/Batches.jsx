import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { batchService } from "../../services/batch.service.js";
import { programService } from "../../services/program.service.js";
import BatchFormModal from "./BatchFormModal.jsx";
import "./Batches.css";

const STATUS_OPTIONS = [
  "",
  "planned",
  "enrolling",
  "active",
  "completed",
  "cancelled",
  "archived",
];

export default function Batches() {
  const navigate = useNavigate();
  const [batches, setBatches] = useState([]);
  const [programs, setPrograms] = useState([]);
  const [meta, setMeta] = useState({ page: 1, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [programId, setProgramId] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);

  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => {
      setSearch(searchInput);
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  useEffect(() => {
    programService
      .list({ limit: 100 })
      .then((r) => setPrograms(r.data))
      .catch(() => {});
  }, []);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const result = await batchService.list({
        search: search || undefined,
        programId: programId || undefined,
        status: status || undefined,
        page,
        limit: 20,
      });
      setBatches(result.data);
      setMeta(result.meta ?? { page: 1, total: 0, totalPages: 1 });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, programId, status, page]);

  const empty = !loading && batches.length === 0;

  return (
    <div className="batches-page">
      <div className="batches-container">
        <header className="batches-header">
          <div>
            <h1 className="batches-title">Batches</h1>
            <p className="batches-subtitle">
              Cohorts of students on a specific curriculum version.
            </p>
          </div>
          <button className="btn btn-primary" onClick={() => setShowForm(true)}>
            + New batch
          </button>
        </header>

        {error && (
          <div className="batches-alert batches-alert--error">{error}</div>
        )}

        <div className="batches-filters">
          <div className="batches-filter-group">
            <label className="batches-filter-label" htmlFor="search">
              Search
            </label>
            <input
              id="search"
              className="form-input"
              type="search"
              placeholder="Batch name or code…"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
          </div>
          <div className="batches-filter-group">
            <label className="batches-filter-label" htmlFor="program">
              Program
            </label>
            <select
              id="program"
              className="form-input"
              value={programId}
              onChange={(e) => {
                setProgramId(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All programs</option>
              {programs.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
          <div className="batches-filter-group">
            <label className="batches-filter-label" htmlFor="status">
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
                  {s || "All statuses"}
                </option>
              ))}
            </select>
          </div>
          <div />
        </div>

        <div className="batches-table-wrap">
          {loading ? (
            <div className="batches-empty">Loading batches…</div>
          ) : empty ? (
            <div className="batches-empty">No batches match your filters.</div>
          ) : (
            <>
              <table className="batches-table">
                <thead>
                  <tr>
                    <th>Batch</th>
                    <th>Program</th>
                    <th>Curriculum</th>
                    <th>Students</th>
                    <th>Dates</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {batches.map((b) => (
                    <tr key={b.id} onClick={() => navigate(`/batches/${b.id}`)}>
                      <td>
                        <div className="batches-name">{b.name}</div>
                        <div className="batches-code">{b.batch_code}</div>
                      </td>
                      <td className="batches-meta">{b.program_name}</td>
                      <td className="batches-meta">
                        v{b.curriculum_version_number} · {b.curriculum_title}
                      </td>
                      <td className="batches-meta">
                        {b.student_count}
                        {b.enrollment_limit ? ` / ${b.enrollment_limit}` : ""}
                      </td>
                      <td className="batches-meta">
                        {b.start_date?.slice(0, 10)}
                        {b.end_date ? ` → ${b.end_date.slice(0, 10)}` : ""}
                      </td>
                      <td>
                        <span
                          className={`batches-status batches-status--${b.status}`}
                        >
                          <span className="batches-status-dot" />
                          {b.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="batches-cards">
                {batches.map((b) => (
                  <div
                    key={b.id}
                    className="batches-card"
                    onClick={() => navigate(`/batches/${b.id}`)}
                  >
                    <div className="batches-card-header">
                      <div>
                        <div className="batches-name">{b.name}</div>
                        <div className="batches-code">{b.batch_code}</div>
                      </div>
                      <span
                        className={`batches-status batches-status--${b.status}`}
                      >
                        <span className="batches-status-dot" />
                        {b.status}
                      </span>
                    </div>
                    <div className="batches-meta" style={{ marginBottom: 4 }}>
                      {b.program_name} · v{b.curriculum_version_number}
                    </div>
                    <div className="batches-meta">
                      {b.student_count}
                      {b.enrollment_limit
                        ? ` / ${b.enrollment_limit}`
                        : ""}{" "}
                      students · {b.start_date?.slice(0, 10)}
                    </div>
                  </div>
                ))}
              </div>

              <div className="batches-pagination">
                <span>
                  Page {meta.page} of {meta.totalPages} · {meta.total} total
                </span>
                <div className="batches-pagination-buttons">
                  <button
                    className="batches-pagination-btn"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    Previous
                  </button>
                  <button
                    className="batches-pagination-btn"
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
        <BatchFormModal
          onClose={() => setShowForm(false)}
          onSaved={(b) => {
            setShowForm(false);
            navigate(`/batches/${b.id}`);
          }}
        />
      )}
    </div>
  );
}
