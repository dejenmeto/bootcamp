import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { admissionService } from "../../services/admission.service.js";
import { useAuth } from "../../context/AuthContext.jsx";
import "./Admissions.css";

export default function PublicApply() {
  const { code } = useParams();
  const { user, loading: authLoading } = useAuth();

  const [program, setProgram] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [form, setForm] = useState({
    motivation: "",
    experience: "",
    contact_phone: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(null);

  useEffect(() => {
    // Wait for AuthContext to finish restoring session from localStorage.
    // Without this, opening /apply/<code> in a fresh tab fires the fetch
    // before the access token is set, producing "Missing access token".
    if (authLoading) return;

    if (!user) {
      setError(
        "Please sign in to view this program and submit an application.",
      );
      setLoading(false);
      return;
    }

    let alive = true;
    (async () => {
      try {
        const data = await admissionService.getPublicProgram(code);
        if (alive) setProgram(data);
      } catch (err) {
        if (alive) setError(err.message);
      } finally {
        if (alive) setLoading(false);
      }
    })();

    return () => {
      alive = false;
    };
  }, [code, authLoading, user]);

  function onChange(e) {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
  }

  async function submit(e) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const result = await admissionService.submit(code, form);
      setSubmitted(result);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  if (authLoading || loading) {
    return (
      <div className="apply-page">
        <div className="apply-container">
          <div className="adm-empty">Loading…</div>
        </div>
      </div>
    );
  }

  // Not signed in — show a clear prompt rather than an error dump
  if (!user) {
    return (
      <div className="apply-page">
        <div className="apply-container">
          <Link to="/" className="apply-back">
            ← Back to home
          </Link>
          <div className="adm-alert adm-alert--error">
            You must be signed in to view this program and apply.
          </div>
          <div style={{ marginTop: 16 }}>
            <Link
              to="/login"
              state={{ from: { pathname: `/apply/${code}` } }}
              className="btn btn-primary"
            >
              Sign in to continue
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (error && !program) {
    return (
      <div className="apply-page">
        <div className="apply-container">
          <Link to="/" className="apply-back">
            ← Back to home
          </Link>
          <div className="adm-alert adm-alert--error">{error}</div>
        </div>
      </div>
    );
  }

  return (
    <div className="apply-page">
      <div className="apply-container">
        <Link to="/" className="apply-back">
          ← Back to home
        </Link>

        <div className="apply-hero">
          <h1>{program.name}</h1>
          <p className="apply-hero-meta">
            {program.duration_weeks
              ? `${program.duration_weeks} weeks`
              : "Flexible duration"}
            {" · "}
            {program.delivery_mode?.replace("_", " ")}
            {" · "}
            {program.code}
          </p>
          {program.description && (
            <p className="apply-hero-desc">{program.description}</p>
          )}
        </div>

        {submitted ? (
          <div className="apply-success">
            <h2>✓ Application submitted</h2>
            <p>
              Your application number is{" "}
              <strong>{submitted.application_number}</strong>.
            </p>
            <p>You can track its status on your applications page.</p>
            <div style={{ marginTop: 16 }}>
              <Link to="/my-applications" className="btn btn-primary">
                View my applications
              </Link>
            </div>
          </div>
        ) : (
          <form className="apply-form" onSubmit={submit}>
            <h2>Apply now</h2>

            {error && <div className="adm-alert adm-alert--error">{error}</div>}

            <div className="pmodal-field">
              <label className="form-label">Why do you want to join? *</label>
              <textarea
                className="form-input"
                name="motivation"
                rows={5}
                value={form.motivation}
                onChange={onChange}
                disabled={submitting}
                required
                placeholder="Tell us about your goals and what draws you to this program."
              />
            </div>

            <div className="pmodal-field">
              <label className="form-label">Prior experience</label>
              <textarea
                className="form-input"
                name="experience"
                rows={3}
                value={form.experience}
                onChange={onChange}
                disabled={submitting}
                placeholder="Any coding, projects, or technical background?"
              />
            </div>

            <div className="pmodal-field">
              <label className="form-label">Contact phone</label>
              <input
                className="form-input"
                name="contact_phone"
                value={form.contact_phone}
                onChange={onChange}
                disabled={submitting}
                placeholder="+251…"
              />
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              disabled={submitting || !form.motivation.trim()}
            >
              {submitting ? "Submitting…" : "Submit application"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
