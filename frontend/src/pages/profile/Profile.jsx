import { useEffect, useState } from "react";
import { profileService } from "../../services/profile.service.js";
import { useAuth } from "../../context/AuthContext.jsx";
import "./Profile.css";

const EMPTY_FORM = {
  name: "",
  legal_name: "",
  tagline: "",
  description: "",
  website_url: "",
  contact_email: "",
  contact_phone: "",
  country_code: "ET",
  timezone: "Africa/Addis_Ababa",
  default_currency: "ETB",
  address_line: "",
  city: "",
};

function toForm(profile) {
  if (!profile) return EMPTY_FORM;
  const out = {};
  for (const key of Object.keys(EMPTY_FORM)) {
    out[key] = profile[key] ?? EMPTY_FORM[key];
  }
  return out;
}

export default function Profile() {
  const { hasRole } = useAuth();
  const canEdit = hasRole("super_admin");

  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const data = await profileService.get();
        if (!alive) return;
        setProfile(data);
        setForm(toForm(data));
      } catch (err) {
        if (alive) setError(err.message ?? "Failed to load profile");
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  function onChange(e) {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
  }

  async function onSubmit(e) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSuccess(null);
    try {
      const patch = {};
      for (const [k, v] of Object.entries(form)) {
        if (v === "") patch[k] = null;
        else patch[k] = v;
      }
      const updated = await profileService.update(patch);
      setProfile(updated);
      setForm(toForm(updated));
      setSuccess("Profile saved.");
    } catch (err) {
      setError(err.message ?? "Failed to save");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <div className="profile-loading">Loading profile…</div>;
  }

  return (
    <div className="profile-page">
      <div className="profile-container">
        <header className="profile-header">
          <h1 className="profile-title">Community Profile</h1>
          <p className="profile-subtitle">
            Public information about your bootcamp. Visible on the landing page.
          </p>
        </header>

        {error && (
          <div className="profile-alert profile-alert--error">{error}</div>
        )}
        {success && (
          <div className="profile-alert profile-alert--success">{success}</div>
        )}

        <form className="profile-form" onSubmit={onSubmit}>
          <div className="form-group">
            <label className="form-label" htmlFor="name">
              Display name
            </label>
            <input
              id="name"
              className="form-input"
              name="name"
              value={form.name}
              onChange={onChange}
              disabled={!canEdit}
              required
            />
          </div>

          <div className="profile-row profile-row--two">
            <div className="form-group">
              <label className="form-label" htmlFor="legal_name">
                Legal name
              </label>
              <input
                id="legal_name"
                className="form-input"
                name="legal_name"
                value={form.legal_name}
                onChange={onChange}
                disabled={!canEdit}
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="tagline">
                Tagline
              </label>
              <input
                id="tagline"
                className="form-input"
                name="tagline"
                value={form.tagline}
                onChange={onChange}
                disabled={!canEdit}
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="description">
              Description
            </label>
            <textarea
              id="description"
              className="form-input"
              name="description"
              rows={3}
              value={form.description}
              onChange={onChange}
              disabled={!canEdit}
            />
          </div>

          <div className="profile-row profile-row--two">
            <div className="form-group">
              <label className="form-label" htmlFor="contact_email">
                Contact email
              </label>
              <input
                id="contact_email"
                className="form-input"
                type="email"
                name="contact_email"
                value={form.contact_email}
                onChange={onChange}
                disabled={!canEdit}
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="contact_phone">
                Contact phone
              </label>
              <input
                id="contact_phone"
                className="form-input"
                name="contact_phone"
                value={form.contact_phone}
                onChange={onChange}
                disabled={!canEdit}
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="website_url">
              Website
            </label>
            <input
              id="website_url"
              className="form-input"
              type="url"
              name="website_url"
              value={form.website_url}
              onChange={onChange}
              disabled={!canEdit}
            />
          </div>

          <div className="profile-row profile-row--two">
            <div className="form-group">
              <label className="form-label" htmlFor="address_line">
                Address
              </label>
              <input
                id="address_line"
                className="form-input"
                name="address_line"
                value={form.address_line}
                onChange={onChange}
                disabled={!canEdit}
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="city">
                City
              </label>
              <input
                id="city"
                className="form-input"
                name="city"
                value={form.city}
                onChange={onChange}
                disabled={!canEdit}
              />
            </div>
          </div>

          <div className="profile-row profile-row--two">
            <div className="form-group">
              <label className="form-label" htmlFor="timezone">
                Timezone
              </label>
              <input
                id="timezone"
                className="form-input"
                name="timezone"
                value={form.timezone}
                onChange={onChange}
                disabled={!canEdit}
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="default_currency">
                Currency
              </label>
              <input
                id="default_currency"
                className="form-input"
                name="default_currency"
                value={form.default_currency}
                onChange={onChange}
                disabled={!canEdit}
                maxLength={3}
              />
            </div>
          </div>

          {canEdit ? (
            <div className="profile-actions">
              <button
                type="submit"
                className="btn btn-primary"
                disabled={saving}
              >
                {saving ? "Saving…" : "Save changes"}
              </button>
            </div>
          ) : (
            <p className="profile-hint">
              Only super administrators can edit this profile.
            </p>
          )}
        </form>

        <p className="profile-footer-note">
          Last updated:{" "}
          {profile?.updated_at
            ? new Date(profile.updated_at).toLocaleString()
            : "—"}
        </p>
      </div>
    </div>
  );
}
