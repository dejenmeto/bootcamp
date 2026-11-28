import { useEffect, useState } from "react";
import { useAuth } from "../../context/AuthContext.jsx";
import { learningService } from "../../services/learning.service.js";
import { contentService } from "../../services/content.service.js";
import { userService } from "../../services/user.service.js";
import { useNavigate } from "react-router-dom";
import "./MyProfile.css";

export default function MyProfile() {
  const { user } = useAuth();
  const [batches, setBatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    (async () => {
      try {
        const list = await learningService.myBatches();
        setBatches(list);
      } catch (err) {
        console.error("Failed to load batches", err);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  async function handleAvatarUpload(e) {
    const file = e.target.files[0];
    if (!file) return;

    setUploading(true);
    try {
      // 1. Upload the file to storage
      const uploadedFile = await contentService.uploadFile(file);

      // 2. Save the file ID to the user profile
      await userService.updateMe({ avatar_file_id: uploadedFile.id });

      // 3. Force a page reload to show the new image
      // (A better way is to update AuthContext, but reload is fastest for now)
      window.location.reload();
    } catch (err) {
      alert(err.message || "Failed to upload photo");
    } finally {
      setUploading(false);
    }
  }

  async function handleDeleteAccount() {
    if (
      confirm(
        "Are you absolutely sure you want to delete your account? This action cannot be undone.",
      )
    ) {
      try {
        // 1. Call the backend
        await userService.deleteMe();

        // 2. Clear local storage and context
        alert("Your account has been deleted. You will now be logged out.");
        window.location.href = "/login";
      } catch (err) {
        alert(
          err.message || "Failed to delete account. Please contact support.",
        );
      }
    }
  }

  // Helper to format batch name
  const formatBatch = (name) =>
    name ? name.replace("-", " ") : "Current Batch";

  return (
    <div className="profile-page">
      {/* Breadcrumb */}
      <div className="profile-breadcrumb">
        <span>🏠 Home</span>
        <span>›</span>
        <span>My Profile</span>
      </div>

      <div className="profile-header">
        <h1>My Profile</h1>
        <p>Manage your personal account.</p>
      </div>

      {/* Personal Info Card */}
      <div className="profile-card">
        <div className="profile-avatar-section">
          {/* Avatar Upload Wrapper */}
          <div className="profile-avatar-wrapper">
            {user?.avatar_file_id ? (
              <img
                src={`/api/files/${user.avatar_file_id}`}
                alt="Avatar"
                className="profile-avatar-large"
                style={{ objectFit: "cover" }}
              />
            ) : (
              <div className="profile-avatar-large">
                {user?.first_name?.[0]}
                {user?.last_name?.[0]}
              </div>
            )}

            {/* Camera Icon Overlay */}
            <label className="profile-avatar-upload-btn" title="Change Photo">
              {uploading ? "..." : "📷"}
              <input
                type="file"
                accept="image/*"
                onChange={handleAvatarUpload}
                style={{ display: "none" }}
                disabled={uploading}
              />
            </label>
          </div>

          <div>
            <h2>
              {user?.first_name} {user?.last_name}
            </h2>
            <p className="profile-email">{user?.email}</p>
          </div>
        </div>

        <div className="profile-details-grid">
          <div className="profile-detail-item">
            <span className="profile-icon">📞</span>
            <div>
              <span className="profile-detail-label">Phone</span>
              <span className="profile-detail-value">
                {user?.phone || "Not provided"}
              </span>
            </div>
          </div>
          <div className="profile-detail-item">
            <span className="profile-icon">📍</span>
            <div>
              <span className="profile-detail-label">City/State</span>
              <span className="profile-detail-value">
                {user?.city || "Not provided"}
              </span>
            </div>
          </div>
          <div className="profile-detail-item">
            <span className="profile-icon">🏢</span>
            <div>
              <span className="profile-detail-label">Zip Code</span>
              <span className="profile-detail-value">—</span>
            </div>
          </div>
          <div className="profile-detail-item">
            <span className="profile-icon">🌍</span>
            <div>
              <span className="profile-detail-label">Country</span>
              <span className="profile-detail-value">
                {user?.country_code || "Ethiopia"}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Enrolled Courses Section */}
      <div className="profile-section">
        <h3 className="profile-section-title">Enrolled Courses</h3>

        {loading ? (
          <p>Loading courses...</p>
        ) : batches.length === 0 ? (
          <p>No active enrollments.</p>
        ) : (
          <div className="profile-courses-list">
            {batches.map((batch) => (
              <div key={batch.id} className="profile-course-card">
                <div className="profile-course-header">
                  <span className="profile-course-icon">📚</span>
                  <div>
                    <h4>{batch.program_name}</h4>
                    <p>
                      {batch.duration_weeks
                        ? `${batch.duration_weeks} Weeks`
                        : "6 Months"}
                    </p>
                  </div>
                  <span className="profile-badge profile-badge--paid">
                    Paid
                  </span>
                  <span className="profile-badge profile-badge--status">
                    Selected
                  </span>
                </div>

                <div className="profile-course-body">
                  <h5>Batch Joined</h5>
                  <div className="profile-batch-row">
                    <span className="profile-icon-small">📖</span>
                    <span>{formatBatch(batch.name)}</span>
                    <span className="profile-badge profile-badge--group">
                      Group 1
                    </span>
                    <span className="profile-badge profile-badge--confirmed">
                      Confirmed Group
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Danger Zone */}
      <div className="profile-danger-zone">
        <button className="btn-danger" onClick={handleDeleteAccount}>
          Delete Account
        </button>
        <p className="profile-danger-note">
          <strong>Note:</strong> Deleting your account is irreversible, this
          action can't be reversed even if you delete by accident.
        </p>
        <p className="profile-danger-text">Deleting your account will:</p>
        <ul className="profile-danger-list">
          <li>Delete your account from the platform.</li>
          <li>
            Delete the messages and files you sent, so they no longer appear in
            conversations.
          </li>
          <li>Pass CIRCLEs you created to another member.</li>
        </ul>
      </div>
    </div>
  );
}
