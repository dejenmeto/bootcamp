import { useEffect, useState } from "react";
import { notificationService } from "../../services/notification.service.js";
import "./Notifications.css";

const EVENT_TYPES = [
  {
    type: "application_submitted",
    label: "Application submitted",
    desc: "When someone applies to a program",
  },
  {
    type: "application_approved",
    label: "Application approved",
    desc: "When your application is approved",
  },
  {
    type: "application_rejected",
    label: "Application rejected",
    desc: "When an application is rejected",
  },
  {
    type: "enrollment_confirmed",
    label: "Enrollment confirmed",
    desc: "When you are enrolled in a batch",
  },
  {
    type: "assessment_assigned",
    label: "Assessment assigned",
    desc: "When a new assessment is assigned",
  },
  {
    type: "assessment_graded",
    label: "Assessment graded",
    desc: "When your assessment is graded",
  },
  {
    type: "session_scheduled",
    label: "Live session scheduled",
    desc: "When a new live session is scheduled",
  },
  {
    type: "invoice_issued",
    label: "Invoice issued",
    desc: "When a new invoice is issued to you",
  },
  {
    type: "payment_received",
    label: "Payment received",
    desc: "When a payment is recorded",
  },
  {
    type: "certificate_issued",
    label: "Certificate issued",
    desc: "When you earn a certificate",
  },
  {
    type: "phase_unlocked",
    label: "Phase unlocked",
    desc: "When you unlock the next phase",
  },
];

export default function Preferences() {
  const [preferences, setPreferences] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(null);
  const [error, setError] = useState(null);

  async function load() {
    setLoading(true);
    try {
      const list = await notificationService.getPreferences();
      const map = {};
      for (const p of list ?? []) {
        map[p.notification_type] = {
          email_enabled: p.email_enabled,
          in_app_enabled: p.in_app_enabled,
        };
      }
      setPreferences(map);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  function getPref(type) {
    return preferences[type] ?? { email_enabled: true, in_app_enabled: true };
  }

  async function update(type, field, value) {
    setSaving(type);
    setError(null);
    try {
      const current = getPref(type);
      const payload = {
        emailEnabled: field === "email_enabled" ? value : current.email_enabled,
        inAppEnabled:
          field === "in_app_enabled" ? value : current.in_app_enabled,
      };
      const updated = await notificationService.updatePreference(type, payload);
      setPreferences((p) => ({
        ...p,
        [type]: {
          email_enabled: updated.email_enabled,
          in_app_enabled: updated.in_app_enabled,
        },
      }));
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(null);
    }
  }

  return (
    <div className="notif-page">
      <div className="notif-container">
        <h1 className="notif-title">Notification preferences</h1>
        <p className="notif-subtitle">
          Choose how you want to be notified about each event.
        </p>

        {error && (
          <div
            style={{
              background: "var(--color-danger-soft)",
              color: "var(--color-danger)",
              padding: 12,
              borderRadius: 6,
              marginBottom: 16,
              fontSize: 13,
            }}
          >
            {error}
          </div>
        )}

        {loading ? (
          <div className="bell-empty">Loading preferences…</div>
        ) : (
          <div className="broadcast-card">
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                paddingBottom: 8,
                borderBottom: "2px solid var(--color-border)",
                marginBottom: 4,
              }}
            >
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 600,
                  textTransform: "uppercase",
                  color: "var(--color-text-muted)",
                }}
              >
                Event
              </span>
              <div style={{ display: "flex", gap: 24 }}>
                <span
                  style={{
                    fontSize: 11,
                    fontWeight: 600,
                    textTransform: "uppercase",
                    color: "var(--color-text-muted)",
                  }}
                >
                  Email
                </span>
                <span
                  style={{
                    fontSize: 11,
                    fontWeight: 600,
                    textTransform: "uppercase",
                    color: "var(--color-text-muted)",
                  }}
                >
                  In-app
                </span>
              </div>
            </div>

            {EVENT_TYPES.map((ev) => {
              const pref = getPref(ev.type);
              const isSaving = saving === ev.type;
              return (
                <div key={ev.type} className="pref-row">
                  <div className="pref-info">
                    <div className="pref-name">{ev.label}</div>
                    <div className="pref-desc">{ev.desc}</div>
                  </div>
                  <div className="pref-controls">
                    <label className="pref-toggle">
                      <input
                        type="checkbox"
                        checked={pref.email_enabled}
                        onChange={(e) =>
                          update(ev.type, "email_enabled", e.target.checked)
                        }
                        disabled={isSaving}
                      />
                      {isSaving ? "…" : ""}
                    </label>
                    <label className="pref-toggle">
                      <input
                        type="checkbox"
                        checked={pref.in_app_enabled}
                        onChange={(e) =>
                          update(ev.type, "in_app_enabled", e.target.checked)
                        }
                        disabled={isSaving}
                      />
                    </label>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
