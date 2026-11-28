import { useEffect, useState } from "react";
import { admissionService } from "../../services/admission.service.js";
import { programService } from "../../services/program.service.js";
import ReviewDrawer from "./ReviewDrawer.jsx";
import "./Admissions.css";

const STATUS_OPTIONS = [
  "",
  "submitted",
  "under_review",
  "information_requested",
  "approved",
  "enrolled",
  "rejected",
  "withdrawn",
];

export default function Admissions() {
  const [applications, setApplications] = useState([]);
  const [programs, setPrograms] = useState([]);
  const [meta, setMeta] = useState({ page: 1, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [programId, setProgramId] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);

  const [selectedId, setSelectedId] = useState(null);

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
      const result = await admissionService.list({
        search: search || undefined,
        programId: programId || undefined,
        status: status || undefined,
        page,
        limit: 20,
      });
      setApplications(result.data);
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

  const empty = !loading && applications.length === 0;

  return (
    <div className="adm-page">
      <div className="adm-container">
        <header className="adm-header">
          <div>
            <h1 className="adm-title">Admissions</h1>
            <p className="adm-subtitle">
              Review applications and enroll approved applicants into batches.
            </p>
          </div>
        </header>

        {error && <div className="adm-alert adm-alert--error">{error}</div>}

        <div className="adm-filters">
          <div className="adm-filter-group">
            <label className="adm-filter-label" htmlFor="search">
              Search
            </label>
            <input
              id="search"
              className="form-input"
              type="search"
              placeholder="Application #, email, name…"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
          </div>
          <div className="adm-filter-group">
            <label className="adm-filter-label" htmlFor="program">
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
          <div className="adm-filter-group">
            <label className="adm-filter-label" htmlFor="status">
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
                  {s ? s.replace("_", " ") : "All statuses"}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="adm-table-wrap">
          {loading ? (
            <div className="adm-empty">Loading applications…</div>
          ) : empty ? (
            <div className="adm-empty">No applications match your filters.</div>
          ) : (
            <>
              <table className="adm-table">
                <thead>
                  <tr>
                    <th>Applicant</th>
                    <th>Program</th>
                    <th>Application #</th>
                    <th>Submitted</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {applications.map((a) => (
                    <tr key={a.id} onClick={() => setSelectedId(a.id)}>
                      <td>
                        <div className="adm-name">
                          {a.first_name} {a.last_name}
                        </div>
                        <div className="adm-email">{a.applicant_email}</div>
                      </td>
                      <td className="adm-email">{a.program_name}</td>
                      <td className="adm-code">{a.application_number}</td>
                      <td className="adm-email">
                        {a.submitted_at
                          ? new Date(a.submitted_at).toLocaleDateString()
                          : "—"}
                      </td>
                      <td>
                        <span className={`adm-status adm-status--${a.status}`}>
                          <span className="adm-status-dot" />
                          {a.status.replace("_", " ")}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="adm-cards">
                {applications.map((a) => (
                  <div
                    key={a.id}
                    className="adm-card"
                    onClick={() => setSelectedId(a.id)}
                  >
                    <div className="adm-card-header">
                      <div>
                        <div className="adm-name">
                          {a.first_name} {a.last_name}
                        </div>
                        <div className="adm-email">{a.applicant_email}</div>
                      </div>
                      <span className={`adm-status adm-status--${a.status}`}>
                        <span className="adm-status-dot" />
                        {a.status.replace("_", " ")}
                      </span>
                    </div>
                    <div className="adm-email">
                      {a.program_name} · {a.application_number}
                    </div>
                  </div>
                ))}
              </div>

              <div className="adm-pagination">
                <span>
                  Page {meta.page} of {meta.totalPages} · {meta.total} total
                </span>
                <div className="adm-pagination-buttons">
                  <button
                    className="adm-pagination-btn"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    Previous
                  </button>
                  <button
                    className="adm-pagination-btn"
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

      {selectedId && (
        <ReviewDrawer
          applicationId={selectedId}
          onClose={() => setSelectedId(null)}
          onUpdated={load}
        />
      )}
    </div>
  );
}
