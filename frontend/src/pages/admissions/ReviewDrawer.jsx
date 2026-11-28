import { useEffect, useState } from "react";
import { admissionService } from "../../services/admission.service.js";
import { batchService } from "../../services/batch.service.js";
import "../programs/ProgramModal.css";

export default function ReviewDrawer({ applicationId, onClose, onUpdated }) {
  const [application, setApplication] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  // review form
  const [comments, setComments] = useState("");
  const [reviewing, setReviewing] = useState(false);

  // enroll form
  const [batches, setBatches] = useState([]);
  const [selectedBatch, setSelectedBatch] = useState("");
  const [enrollComments, setEnrollComments] = useState("");
  const [enrolling, setEnrolling] = useState(false);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const app = await admissionService.getById(applicationId);
      setApplication(app);
      if (app.status === "approved") {
        const list = await batchService.list({
          programId: app.program_id,
          limit: 100,
        });
        const eligible = list.data.filter(
          (b) => !["cancelled", "archived", "completed"].includes(b.status),
        );
        setBatches(eligible);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load(); /* eslint-disable-next-line */
  }, [applicationId]);

  async function review(decision) {
    setReviewing(true);
    setError(null);
    setSuccess(null);
    try {
      await admissionService.review(
        applicationId,
        decision,
        comments || undefined,
      );
      setSuccess(`Marked as ${decision.replace("_", " ")}.`);
      setComments("");
      await load();
      onUpdated();
    } catch (err) {
      setError(err.message);
    } finally {
      setReviewing(false);
    }
  }

  async function enroll() {
    setEnrolling(true);
    setError(null);
    setSuccess(null);
    try {
      await admissionService.approveAndEnroll(
        applicationId,
        selectedBatch,
        enrollComments || undefined,
      );
      setSuccess("Applicant enrolled successfully.");
      setSelectedBatch("");
      setEnrollComments("");
      await load();
      onUpdated();
    } catch (err) {
      setError(err.message);
    } finally {
      setEnrolling(false);
    }
  }

  return (
    <div className="pdrawer-backdrop" onClick={onClose}>
      <div className="pdrawer" onClick={(e) => e.stopPropagation()}>
        <div className="pdrawer-header">
          <h2 className="pmodal-title">
            {loading
              ? "Loading…"
              : `Application ${application?.application_number ?? ""}`}
          </h2>
          <button className="pmodal-close" onClick={onClose} aria-label="Close">
            ×
          </button>
        </div>

        <div className="pdrawer-body">
          {error && <div className="pmodal-error">{error}</div>}
          {success && (
            <div
              style={{
                background: "var(--color-success-soft)",
                color: "var(--color-success)",
                padding: "12px",
                borderRadius: "var(--radius-sm)",
                marginBottom: "12px",
                fontSize: "13px",
              }}
            >
              {success}
            </div>
          )}

          {application && (
            <>
              <div style={{ marginBottom: 16 }}>
                <div style={{ fontWeight: 600, fontSize: 16 }}>
                  {application.first_name} {application.last_name}
                </div>
                <div style={{ color: "var(--color-text-muted)", fontSize: 13 }}>
                  {application.applicant_email}
                  {application.contact_phone &&
                    ` · ${application.contact_phone}`}
                </div>
              </div>

              <div style={{ marginBottom: 16 }}>
                <div
                  style={{
                    fontSize: 11,
                    fontWeight: 600,
                    textTransform: "uppercase",
                    color: "var(--color-text-muted)",
                    marginBottom: 4,
                  }}
                >
                  Program
                </div>
                <div style={{ fontSize: 14 }}>
                  {application.program_name} ({application.program_code})
                </div>
              </div>

              <div style={{ marginBottom: 16 }}>
                <div
                  style={{
                    fontSize: 11,
                    fontWeight: 600,
                    textTransform: "uppercase",
                    color: "var(--color-text-muted)",
                    marginBottom: 4,
                  }}
                >
                  Status
                </div>
                <span
                  className={`adm-status adm-status--${application.status}`}
                >
                  <span className="adm-status-dot" />
                  {application.status.replace("_", " ")}
                </span>
              </div>

              {application.motivation && (
                <div style={{ marginBottom: 16 }}>
                  <div
                    style={{
                      fontSize: 11,
                      fontWeight: 600,
                      textTransform: "uppercase",
                      color: "var(--color-text-muted)",
                      marginBottom: 4,
                    }}
                  >
                    Motivation
                  </div>
                  <div
                    style={{
                      fontSize: 13,
                      lineHeight: 1.6,
                      whiteSpace: "pre-wrap",
                      background: "var(--color-bg)",
                      padding: 12,
                      borderRadius: "var(--radius-sm)",
                    }}
                  >
                    {application.motivation}
                  </div>
                </div>
              )}

              {application.experience && (
                <div style={{ marginBottom: 16 }}>
                  <div
                    style={{
                      fontSize: 11,
                      fontWeight: 600,
                      textTransform: "uppercase",
                      color: "var(--color-text-muted)",
                      marginBottom: 4,
                    }}
                  >
                    Experience
                  </div>
                  <div
                    style={{
                      fontSize: 13,
                      lineHeight: 1.6,
                      whiteSpace: "pre-wrap",
                      background: "var(--color-bg)",
                      padding: 12,
                      borderRadius: "var(--radius-sm)",
                    }}
                  >
                    {application.experience}
                  </div>
                </div>
              )}

              {application.reviews?.length > 0 && (
                <div style={{ marginBottom: 16 }}>
                  <div
                    style={{
                      fontSize: 11,
                      fontWeight: 600,
                      textTransform: "uppercase",
                      color: "var(--color-text-muted)",
                      marginBottom: 8,
                    }}
                  >
                    Review history
                  </div>
                  {application.reviews.map((r) => (
                    <div
                      key={r.id}
                      style={{
                        padding: "8px 0",
                        borderBottom: "1px solid var(--color-border)",
                        fontSize: 12,
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                        }}
                      >
                        <strong>{r.decision.replace("_", " ")}</strong>
                        <span style={{ color: "var(--color-text-muted)" }}>
                          {new Date(r.decided_at).toLocaleString()}
                        </span>
                      </div>
                      <div style={{ color: "var(--color-text-muted)" }}>
                        {r.reviewer_email}
                      </div>
                      {r.comments && (
                        <div style={{ marginTop: 4 }}>{r.comments}</div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* Review actions */}
              {!["enrolled", "withdrawn"].includes(application.status) && (
                <div
                  style={{
                    marginTop: 24,
                    paddingTop: 16,
                    borderTop: "1px solid var(--color-border)",
                  }}
                >
                  <div
                    style={{
                      fontSize: 11,
                      fontWeight: 600,
                      textTransform: "uppercase",
                      color: "var(--color-text-muted)",
                      marginBottom: 8,
                    }}
                  >
                    Review
                  </div>
                  <div className="pmodal-field">
                    <label className="form-label">Comments (optional)</label>
                    <textarea
                      className="form-input"
                      rows={2}
                      value={comments}
                      onChange={(e) => setComments(e.target.value)}
                      disabled={reviewing || enrolling}
                    />
                  </div>
                  <div
                    style={{
                      display: "flex",
                      gap: 6,
                      flexWrap: "wrap",
                      marginTop: 8,
                    }}
                  >
                    <button
                      className="pmodal-btn pmodal-btn--primary"
                      disabled={reviewing || enrolling}
                      onClick={() => review("approved")}
                    >
                      Approve
                    </button>
                    <button
                      className="pmodal-btn"
                      disabled={reviewing || enrolling}
                      onClick={() => review("under_review")}
                    >
                      Mark under review
                    </button>
                    <button
                      className="pmodal-btn"
                      disabled={reviewing || enrolling}
                      onClick={() => review("request_information")}
                    >
                      Request info
                    </button>
                    <button
                      className="pmodal-btn pmodal-btn--danger"
                      disabled={reviewing || enrolling}
                      onClick={() => review("rejected")}
                    >
                      Reject
                    </button>
                  </div>
                </div>
              )}

              {/* Enroll action — only if approved */}
              {application.status === "approved" && (
                <div
                  style={{
                    marginTop: 24,
                    paddingTop: 16,
                    borderTop: "1px solid var(--color-border)",
                  }}
                >
                  <div
                    style={{
                      fontSize: 11,
                      fontWeight: 600,
                      textTransform: "uppercase",
                      color: "var(--color-text-muted)",
                      marginBottom: 8,
                    }}
                  >
                    Enroll into batch
                  </div>
                  <div className="pmodal-field">
                    <label className="form-label">Batch *</label>
                    <select
                      className="form-input"
                      value={selectedBatch}
                      onChange={(e) => setSelectedBatch(e.target.value)}
                      disabled={enrolling}
                    >
                      <option value="">Select a batch…</option>
                      {batches.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name} ({b.batch_code}) — {b.student_count}/
                          {b.enrollment_limit ?? "∞"}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="pmodal-field">
                    <label className="form-label">
                      Enrollment note (optional)
                    </label>
                    <textarea
                      className="form-input"
                      rows={2}
                      value={enrollComments}
                      onChange={(e) => setEnrollComments(e.target.value)}
                      disabled={enrolling}
                    />
                  </div>
                  <button
                    className="pmodal-btn pmodal-btn--primary"
                    disabled={enrolling || !selectedBatch}
                    onClick={enroll}
                    style={{ marginTop: 8 }}
                  >
                    {enrolling ? "Enrolling…" : "Enroll into batch"}
                  </button>
                </div>
              )}

              {application.status === "enrolled" && (
                <div
                  style={{
                    marginTop: 16,
                    padding: 12,
                    background: "var(--color-success-soft)",
                    borderRadius: "var(--radius-sm)",
                    color: "var(--color-success)",
                    fontSize: 13,
                  }}
                >
                  ✓ Enrolled in{" "}
                  <strong>{application.enrolled_batch_name}</strong> (
                  {application.enrolled_batch_code})
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
