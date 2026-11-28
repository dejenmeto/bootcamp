import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { batchService } from "../../services/batch.service.js";
import { userService } from "../../services/user.service.js";
import { useAuth } from "../../context/AuthContext.jsx"; // Added
import TransferModal from "./TransferModal.jsx";
import BatchProgressTab from "./BatchProgressTab.jsx";
import "./Batches.css";
import LiveSessionsTab from "../live-sessions/LiveSessionsTab.jsx";

export default function BatchDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { hasRole } = useAuth(); // Added
  const isSuperAdmin = hasRole("super_admin"); // Added

  const [batch, setBatch] = useState(null);
  const [tab, setTab] = useState("overview");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  // tab data
  const [enrollments, setEnrollments] = useState([]);
  const [staff, setStaff] = useState([]);
  const [groups, setGroups] = useState([]);
  const [allUsers, setAllUsers] = useState([]);

  const [transferTarget, setTransferTarget] = useState(null);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const b = await batchService.getById(id);
      setBatch(b);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function loadTabData() {
    try {
      if (tab === "students") {
        const [enr, users] = await Promise.all([
          batchService.listEnrollments(id),
          userService.list({ limit: 100 }),
        ]);
        setEnrollments(enr);
        setAllUsers(users.data);
      } else if (tab === "staff") {
        const [st, users] = await Promise.all([
          batchService.listStaff(id),
          userService.list({ limit: 100 }),
        ]);
        setStaff(st);
        setAllUsers(users.data);
      } else if (tab === "groups") {
        const [g, users] = await Promise.all([
          batchService.listGroups(id),
          userService.list({ limit: 100 }),
        ]);
        setGroups(g);
        setAllUsers(users.data);
      }
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => {
    load();
  }, [id]);
  useEffect(() => {
    loadTabData(); /* eslint-disable-next-line */
  }, [tab, id]);

  function clearMessages() {
    setError(null);
    setSuccess(null);
  }

  async function addStudent(userId) {
    clearMessages();
    try {
      await batchService.enroll(id, userId);
      setSuccess("Student enrolled.");
      loadTabData();
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function removeEnrollment(enrollmentId) {
    if (!confirm("Remove this enrollment?")) return;
    clearMessages();
    try {
      await batchService.removeEnrollment(id, enrollmentId);
      setSuccess("Enrollment removed.");
      loadTabData();
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function assignStaff(userId, type) {
    clearMessages();
    try {
      await batchService.assignStaff(id, userId, type);
      setSuccess("Staff assigned.");
      loadTabData();
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function endStaff(assignmentId) {
    if (!confirm("End this staff assignment?")) return;
    clearMessages();
    try {
      await batchService.endStaff(id, assignmentId);
      setSuccess("Assignment ended.");
      loadTabData();
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function createGroup(name, groupCode) {
    clearMessages();
    try {
      await batchService.createGroup(id, { name, group_code: groupCode });
      setSuccess("Group created.");
      loadTabData();
    } catch (err) {
      setError(err.message);
    }
  }

  async function addGroupMember(groupId, userId) {
    clearMessages();
    try {
      await batchService.addGroupMember(id, groupId, userId);
      setSuccess("Member added.");
      loadTabData();
    } catch (err) {
      setError(err.message);
    }
  }

  async function removeGroupMember(groupId, membershipId) {
    if (!confirm("Remove from group?")) return;
    clearMessages();
    try {
      await batchService.removeGroupMember(id, groupId, membershipId);
      setSuccess("Member removed.");
      loadTabData();
    } catch (err) {
      setError(err.message);
    }
  }

  if (loading) {
    return (
      <div className="batch-detail-page">
        <div className="batches-empty">Loading batch…</div>
      </div>
    );
  }
  if (!batch) {
    return (
      <div className="batch-detail-page">
        <div className="batches-alert batches-alert--error">
          {error || "Batch not found"}
        </div>
      </div>
    );
  }

  const enrolledUserIds = new Set(
    enrollments.filter((e) => e.status === "active").map((e) => e.user_id),
  );
  const availableUsers = allUsers.filter((u) => !enrolledUserIds.has(u.id));

  // Define which tabs are visible based on role
  const availableTabs = isSuperAdmin
    ? ["overview", "students", "staff", "groups", "sessions", "progress"]
    : ["overview", "sessions", "progress"];

  return (
    <div className="batch-detail-page">
      <div className="batch-detail-container">
        <Link to="/batches" className="batch-detail-back">
          ← Back to batches
        </Link>

        <header className="batch-detail-header">
          <h1 className="batch-detail-title">
            {batch.name}
            <span className={`batches-status batches-status--${batch.status}`}>
              <span className="batches-status-dot" />
              {batch.status}
            </span>
          </h1>
          <p className="batch-detail-subtitle">
            {batch.program_name} · v{batch.curriculum_version_number} (
            {batch.curriculum_title}) · {batch.batch_code}
          </p>
        </header>

        {error && (
          <div className="batches-alert batches-alert--error">{error}</div>
        )}
        {success && (
          <div className="batches-alert batches-alert--success">{success}</div>
        )}

        <div className="batch-detail-meta-grid">
          <div className="batch-detail-meta-card">
            <div className="batch-detail-meta-label">Students</div>
            <div className="batch-detail-meta-value">
              {batch.student_count}
              {batch.enrollment_limit && ` / ${batch.enrollment_limit}`}
            </div>
          </div>
          <div className="batch-detail-meta-card">
            <div className="batch-detail-meta-label">Start</div>
            <div className="batch-detail-meta-value">
              {batch.start_date?.slice(0, 10)}
            </div>
          </div>
          <div className="batch-detail-meta-card">
            <div className="batch-detail-meta-label">End</div>
            <div className="batch-detail-meta-value">
              {batch.end_date?.slice(0, 10) ?? "—"}
            </div>
          </div>
          <div className="batch-detail-meta-card">
            <div className="batch-detail-meta-label">Delivery</div>
            <div className="batch-detail-meta-value">
              {batch.delivery_mode.replace("_", " ")}
            </div>
          </div>
        </div>

        <div className="batch-detail-tabs">
          {availableTabs.map((t) => (
            <button
              key={t}
              className={`batch-detail-tab${tab === t ? " batch-detail-tab--active" : ""}`}
              onClick={() => {
                setTab(t);
                clearMessages();
              }}
            >
              {t === "sessions"
                ? "Live sessions"
                : t.charAt(0).toUpperCase() + t.slice(1)}
            </button>
          ))}
        </div>

        {tab === "overview" && <OverviewTab batch={batch} />}

        {/* Guard the tab content blocks as well */}
        {tab === "students" && isSuperAdmin && (
          <StudentsTab
            enrollments={enrollments}
            availableUsers={availableUsers}
            onAdd={addStudent}
            onRemove={removeEnrollment}
            onTransfer={(enrollmentId) => setTransferTarget(enrollmentId)}
          />
        )}
        {tab === "staff" && isSuperAdmin && (
          <StaffTab
            staff={staff}
            allUsers={allUsers}
            onAssign={assignStaff}
            onEnd={endStaff}
          />
        )}
        {tab === "sessions" && <LiveSessionsTab batchId={id} />}
        {tab === "groups" && isSuperAdmin && (
          <GroupsTab
            groups={groups}
            enrollments={enrollments}
            onCreateGroup={createGroup}
            onAddMember={addGroupMember}
            onRemoveMember={removeGroupMember}
            batchId={id}
          />
        )}
        {tab === "progress" && <BatchProgressTab batchId={id} />}
      </div>

      {transferTarget && (
        <TransferModal
          sourceEnrollmentId={transferTarget}
          currentBatchId={id}
          onClose={() => setTransferTarget(null)}
          onTransferred={() => {
            setTransferTarget(null);
            setSuccess("Student transferred.");
            loadTabData();
            load();
          }}
        />
      )}
    </div>
  );
}

function OverviewTab({ batch }) {
  return (
    <div className="batch-detail-panel">
      <h2 className="batch-detail-panel-title">Overview</h2>
      <p style={{ color: "var(--color-text-muted)", fontSize: 13 }}>
        Batch {batch.batch_code} · Year {batch.batch_year}
      </p>
      <p style={{ fontSize: 13 }}>
        <strong>Program:</strong> {batch.program_name} ({batch.program_code})
      </p>
      <p style={{ fontSize: 13 }}>
        <strong>Curriculum:</strong> v{batch.curriculum_version_number} —{" "}
        {batch.curriculum_title}
      </p>
    </div>
  );
}

function StudentsTab({
  enrollments,
  availableUsers,
  onAdd,
  onRemove,
  onTransfer,
}) {
  const [selectedUser, setSelectedUser] = useState("");

  return (
    <div className="batch-detail-panel">
      <div className="batch-detail-panel-header">
        <h2 className="batch-detail-panel-title">
          Students ({enrollments.length})
        </h2>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <select
            className="form-input"
            style={{ minWidth: 220, fontSize: 13, padding: "6px 10px" }}
            value={selectedUser}
            onChange={(e) => setSelectedUser(e.target.value)}
          >
            <option value="">Select a user to enroll…</option>
            {availableUsers.map((u) => (
              <option key={u.id} value={u.id}>
                {u.email} — {u.first_name} {u.last_name}
              </option>
            ))}
          </select>
          <button
            className="batch-detail-btn batch-detail-btn--primary"
            disabled={!selectedUser}
            onClick={() => {
              onAdd(selectedUser);
              setSelectedUser("");
            }}
          >
            + Enroll
          </button>
        </div>
      </div>

      {enrollments.length === 0 ? (
        <div className="batch-detail-empty">No students enrolled yet.</div>
      ) : (
        <table className="batch-detail-table">
          <thead>
            <tr>
              <th>Student</th>
              <th>Enrolled</th>
              <th>Status</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {enrollments.map((e) => (
              <tr key={e.id}>
                <td>
                  <div>
                    {e.first_name} {e.last_name}
                  </div>
                  <div className="batches-meta">{e.email}</div>
                </td>
                <td className="batches-meta">
                  {new Date(e.enrolled_at).toLocaleDateString()}
                </td>
                <td>
                  <span style={{ textTransform: "capitalize", fontSize: 12 }}>
                    {e.status}
                  </span>
                </td>
                <td>
                  {e.status === "active" && (
                    <div style={{ display: "flex", gap: 4 }}>
                      <button
                        className="batch-detail-btn"
                        onClick={() => onTransfer(e.id)}
                      >
                        Transfer
                      </button>
                      <button
                        className="batch-detail-btn batch-detail-btn--danger"
                        onClick={() => onRemove(e.id)}
                      >
                        Remove
                      </button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

function StaffTab({ staff, allUsers, onAssign, onEnd }) {
  const [selectedUser, setSelectedUser] = useState("");
  const [type, setType] = useState("instructor");

  const assigned = new Set(
    staff.map((s) => `${s.user_id}-${s.assignment_type}`),
  );
  const eligible = allUsers.filter(
    (u) =>
      ["instructor", "mentor"].includes(u.roles?.[0]) ||
      u.roles?.some((r) => ["instructor", "mentor", "super_admin"].includes(r)),
  );
  const available = eligible.filter((u) => !assigned.has(`${u.id}-${type}`));

  return (
    <div className="batch-detail-panel">
      <div className="batch-detail-panel-header">
        <h2 className="batch-detail-panel-title">Staff ({staff.length})</h2>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <select
            className="form-input"
            style={{ fontSize: 13, padding: "6px 10px" }}
            value={type}
            onChange={(e) => setType(e.target.value)}
          >
            <option value="instructor">Instructor</option>
            <option value="mentor">Mentor</option>
            <option value="assistant">Assistant</option>
            <option value="coordinator">Coordinator</option>
          </select>
          <select
            className="form-input"
            style={{ minWidth: 220, fontSize: 13, padding: "6px 10px" }}
            value={selectedUser}
            onChange={(e) => setSelectedUser(e.target.value)}
          >
            <option value="">Select a user…</option>
            {available.map((u) => (
              <option key={u.id} value={u.id}>
                {u.email} — {u.first_name} {u.last_name}
              </option>
            ))}
          </select>
          <button
            className="batch-detail-btn batch-detail-btn--primary"
            disabled={!selectedUser}
            onClick={() => {
              onAssign(selectedUser, type);
              setSelectedUser("");
            }}
          >
            + Assign
          </button>
        </div>
      </div>

      {staff.length === 0 ? (
        <div className="batch-detail-empty">No staff assigned yet.</div>
      ) : (
        <table className="batch-detail-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Role</th>
              <th>Assigned</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {staff.map((s) => (
              <tr key={s.id}>
                <td>
                  <div>
                    {s.first_name} {s.last_name}
                  </div>
                  <div className="batches-meta">{s.email}</div>
                </td>
                <td>
                  <span className="batch-detail-badge batch-detail-badge--role">
                    {s.assignment_type}
                  </span>
                </td>
                <td className="batches-meta">
                  {new Date(s.assigned_at).toLocaleDateString()}
                </td>
                <td>
                  <button
                    className="batch-detail-btn batch-detail-btn--danger"
                    onClick={() => onEnd(s.id)}
                  >
                    End
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

function GroupsTab({
  groups,
  enrollments,
  onCreateGroup,
  onAddMember,
  onRemoveMember,
  batchId,
}) {
  const [newName, setNewName] = useState("");
  const [newCode, setNewCode] = useState("");

  const activeStudents = enrollments.filter((e) => e.status === "active");

  return (
    <div className="batch-detail-panel">
      <div className="batch-detail-panel-header">
        <h2 className="batch-detail-panel-title">Groups ({groups.length})</h2>
      </div>

      <div
        style={{ display: "flex", gap: 8, marginBottom: 16, flexWrap: "wrap" }}
      >
        <input
          className="form-input"
          placeholder="Group name"
          style={{ flex: 1, minWidth: 160, fontSize: 13 }}
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
        />
        <input
          className="form-input"
          placeholder="Code (e.g. alpha)"
          style={{ flex: 1, minWidth: 140, fontSize: 13 }}
          value={newCode}
          onChange={(e) => setNewCode(e.target.value)}
        />
        <button
          className="batch-detail-btn batch-detail-btn--primary"
          disabled={!newName.trim() || !newCode.trim()}
          onClick={() => {
            onCreateGroup(newName.trim(), newCode.trim());
            setNewName("");
            setNewCode("");
          }}
        >
          + Create group
        </button>
      </div>

      {groups.length === 0 ? (
        <div className="batch-detail-empty">No groups yet.</div>
      ) : (
        <div className="batch-groups-grid">
          {groups.map((g) => (
            <GroupCard
              key={g.id}
              group={g}
              batchId={batchId}
              activeStudents={activeStudents}
              onAddMember={onAddMember}
              onRemoveMember={onRemoveMember}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function GroupCard({
  group,
  batchId,
  activeStudents,
  onAddMember,
  onRemoveMember,
}) {
  const [members, setMembers] = useState([]);
  const [selectedUser, setSelectedUser] = useState("");
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    try {
      const m = await batchService.listGroupMembers(batchId, group.id);
      setMembers(m);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load(); /* eslint-disable-next-line */
  }, [group.id]);

  const memberIds = new Set(members.map((m) => m.user_id));
  const eligible = activeStudents.filter((s) => !memberIds.has(s.user_id));

  return (
    <div className="batch-group-card">
      <div className="batch-group-header">
        <div>
          <div className="batch-group-name">{group.name}</div>
          <div className="batch-group-code">
            {group.group_code} · {group.member_count} members
          </div>
        </div>
      </div>

      <div style={{ display: "flex", gap: 6, marginTop: 8 }}>
        <select
          className="form-input"
          style={{ flex: 1, fontSize: 12, padding: "4px 8px" }}
          value={selectedUser}
          onChange={(e) => setSelectedUser(e.target.value)}
        >
          <option value="">Add student…</option>
          {eligible.map((s) => (
            <option key={s.user_id} value={s.user_id}>
              {s.first_name} {s.last_name}
            </option>
          ))}
        </select>
        <button
          className="batch-detail-btn"
          disabled={!selectedUser}
          onClick={async () => {
            await onAddMember(group.id, selectedUser);
            setSelectedUser("");
            load();
          }}
        >
          Add
        </button>
      </div>

      <div className="batch-group-members">
        {loading ? (
          <div className="batches-meta">Loading…</div>
        ) : members.length === 0 ? (
          <div className="batches-meta">No members yet.</div>
        ) : (
          members.map((m) => (
            <div
              key={m.id}
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                padding: "6px 0",
                borderBottom: "1px solid var(--color-border)",
                fontSize: 13,
              }}
            >
              <span>
                {m.first_name} {m.last_name}
                {m.is_leader && (
                  <span
                    className="batch-detail-badge batch-detail-badge--leader"
                    style={{ marginLeft: 6 }}
                  >
                    Leader
                  </span>
                )}
              </span>
              <button
                className="batch-detail-btn batch-detail-btn--danger"
                style={{ fontSize: 11, padding: "2px 8px" }}
                onClick={async () => {
                  await onRemoveMember(group.id, m.id);
                  load();
                }}
              >
                Remove
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
