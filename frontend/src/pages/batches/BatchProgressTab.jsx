import { useEffect, useState } from "react";
import { batchService } from "../../services/batch.service.js";
import "./BatchProgressTab.css";

export default function BatchProgressTab({ initialBatchId }) {
  // State for Dropdowns
  const [batches, setBatches] = useState([]);
  const [selectedBatchId, setSelectedBatchId] = useState(initialBatchId || "");

  const [weeks, setWeeks] = useState([]);
  const [selectedWeek, setSelectedWeek] = useState("");

  const [gridData, setGridData] = useState({ groups: [], students: [] });
  const [selectedGroup, setSelectedGroup] = useState("all");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // 1. Load all Batches on mount
  useEffect(() => {
    (async () => {
      try {
        const res = await batchService.list({ limit: 100 });
        setBatches(res.data);
        if (!initialBatchId && res.data.length > 0) {
          setSelectedBatchId(res.data[0].id);
        }
      } catch (err) {
        setError(err.message);
      }
    })();
  }, [initialBatchId]);

  // 2. Load Weeks & Groups when Batch changes
  useEffect(() => {
    if (!selectedBatchId) return;
    (async () => {
      setLoading(true);
      try {
        const [weekList, groupList] = await Promise.all([
          batchService.getEvaluationWeeks(selectedBatchId),
          batchService.getEvaluationGroups(selectedBatchId), // We need to add this endpoint
        ]);
        setWeeks(weekList);
        if (weekList.length > 0) setSelectedWeek(weekList[0].id);

        // If groups fail, just continue with empty
        setGridData((prev) => ({ ...prev, groups: groupList || [] }));
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    })();
  }, [selectedBatchId]);

  // 3. Load Grid when Week changes
  useEffect(() => {
    if (!selectedBatchId || !selectedWeek) return;
    (async () => {
      setLoading(true);
      try {
        const data = await batchService.getEvaluationGrid(
          selectedBatchId,
          selectedWeek,
        );
        setGridData(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    })();
  }, [selectedBatchId, selectedWeek]);

  const getScoreColor = (score) => {
    if (score === null || score === undefined) return "bg-gray";
    if (score >= 80) return "bg-green";
    if (score >= 60) return "bg-yellow";
    return "bg-red";
  };

  const filteredStudents =
    selectedGroup === "all"
      ? gridData.students
      : gridData.students.filter((s) => s.group_id === selectedGroup);

  const groupScores = gridData.groups.map((group) => {
    const groupStudents = gridData.students.filter(
      (s) => s.group_id === group.id,
    );
    if (groupStudents.length === 0)
      return {
        ...group,
        scores: {
          step1: null,
          step2: null,
          step3: null,
          step4: null,
          step5: null,
          weekly: null,
        },
      };

    const avg = (key) => {
      const valid = groupStudents
        .map((s) => s.scores[key])
        .filter((s) => s !== null);
      return valid.length === 0
        ? null
        : Math.round(valid.reduce((a, b) => a + b, 0) / valid.length);
    };

    return {
      ...group,
      scores: {
        step1: avg("step1"),
        step2: avg("step2"),
        step3: avg("step3"),
        step4: avg("step4"),
        step5: avg("step5"),
        weekly: avg("weekly"),
      },
    };
  });

  return (
    <div className="eval-container">
      {error && <div className="alert alert-error">{error}</div>}

      {/* Dropdowns */}
      <div className="eval-header">
        <div className="eval-selector">
          <label>Batch</label>
          <select
            className="form-input"
            value={selectedBatchId}
            onChange={(e) => setSelectedBatchId(e.target.value)}
          >
            {batches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name} ({b.batch_code})
              </option>
            ))}
          </select>
        </div>

        <div className="eval-selector">
          <label>Group</label>
          <select
            className="form-input"
            value={selectedGroup}
            onChange={(e) => setSelectedGroup(e.target.value)}
          >
            <option value="all">All Groups</option>
            {gridData.groups.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </select>
        </div>

        <div className="eval-selector">
          <label>Course Week</label>
          <select
            className="form-input"
            value={selectedWeek}
            onChange={(e) => setSelectedWeek(e.target.value)}
            disabled={loading || weeks.length === 0}
          >
            {weeks.length === 0 && <option value="">No weeks available</option>}
            {weeks.map((w) => (
              <option key={w.id} value={w.id}>
                Week {w.sequence_number}: {w.title} ({w.phase_title})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Render Grids (Only if data exists) */}
      {selectedWeek ? (
        <>
          <div className="eval-section">
            <h3 className="eval-section-title">Group Score</h3>
            <div className="eval-table-wrapper">
              <table className="eval-table">
                <thead>
                  <tr>
                    <th>Group Name</th>
                    <th>
                      <div className="eval-th-title">Step 1</div>
                      <div className="eval-th-sub">Watched Videos</div>
                    </th>
                    <th>
                      <div className="eval-th-title">Step 2</div>
                      <div className="eval-th-sub">Attended Class</div>
                    </th>
                    <th>
                      <div className="eval-th-title">Step 3</div>
                      <div className="eval-th-sub">Checklist</div>
                    </th>
                    <th>
                      <div className="eval-th-title">Step 4</div>
                      <div className="eval-th-sub">Exercises</div>
                    </th>
                    <th>
                      <div className="eval-th-title">Step 5</div>
                      <div className="eval-th-sub">Group</div>
                    </th>
                    <th>Weekly Score</th>
                  </tr>
                </thead>
                <tbody>
                  {groupScores.length === 0 && (
                    <tr>
                      <td
                        colSpan="7"
                        style={{
                          padding: 24,
                          textAlign: "center",
                          color: "#64748b",
                        }}
                      >
                        No groups created for this batch yet.
                      </td>
                    </tr>
                  )}
                  {groupScores.map((group) => (
                    <tr key={group.id}>
                      <td className="eval-group-name">{group.name}</td>
                      <td>
                        <div
                          className={`eval-score-box ${getScoreColor(group.scores.step1)}`}
                        >
                          {group.scores.step1 ?? ""}
                        </div>
                      </td>
                      <td>
                        <div
                          className={`eval-score-box ${getScoreColor(group.scores.step2)}`}
                        >
                          {group.scores.step2 ?? ""}
                        </div>
                      </td>
                      <td>
                        <div
                          className={`eval-score-box ${getScoreColor(group.scores.step3)}`}
                        >
                          {group.scores.step3 ?? ""}
                        </div>
                      </td>
                      <td>
                        <div
                          className={`eval-score-box ${getScoreColor(group.scores.step4)}`}
                        >
                          {group.scores.step4 ?? ""}
                        </div>
                      </td>
                      <td>
                        <div
                          className={`eval-score-box ${getScoreColor(group.scores.step5)}`}
                        >
                          {group.scores.step5 ?? ""}
                        </div>
                      </td>
                      <td>
                        <div
                          className={`eval-score-box ${getScoreColor(group.scores.weekly)}`}
                        >
                          {group.scores.weekly ?? ""}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="eval-section">
            <h3 className="eval-section-title">Individual Score</h3>
            <div className="eval-table-wrapper">
              <table className="eval-table">
                <thead>
                  <tr>
                    <th>Student Name</th>
                    <th>
                      <div className="eval-th-title">Step 1</div>
                      <div className="eval-th-sub">Watched Videos</div>
                    </th>
                    <th>
                      <div className="eval-th-title">Step 2</div>
                      <div className="eval-th-sub">Attended Class</div>
                    </th>
                    <th>
                      <div className="eval-th-title">Step 3</div>
                      <div className="eval-th-sub">Checklist</div>
                    </th>
                    <th>
                      <div className="eval-th-title">Step 4</div>
                      <div className="eval-th-sub">Exercises</div>
                    </th>
                    <th>
                      <div className="eval-th-title">Step 5</div>
                      <div className="eval-th-sub">Group</div>
                    </th>
                    <th>Weekly Score</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredStudents.length === 0 && (
                    <tr>
                      <td
                        colSpan="7"
                        style={{
                          padding: 24,
                          textAlign: "center",
                          color: "#64748b",
                        }}
                      >
                        No students enrolled in this batch yet.
                      </td>
                    </tr>
                  )}
                  {filteredStudents.map((student) => (
                    <tr key={student.user_id}>
                      <td className="eval-group-name">
                        {student.first_name} {student.last_name}
                      </td>
                      <td>
                        <div
                          className={`eval-score-box ${getScoreColor(student.scores.step1)}`}
                        >
                          {student.scores.step1}
                        </div>
                      </td>
                      <td>
                        <div
                          className={`eval-score-box ${getScoreColor(student.scores.step2)}`}
                        >
                          {student.scores.step2}
                        </div>
                      </td>
                      <td>
                        <div
                          className={`eval-score-box ${getScoreColor(student.scores.step3)}`}
                        >
                          {student.scores.step3}
                        </div>
                      </td>
                      <td>
                        <div
                          className={`eval-score-box ${getScoreColor(student.scores.step4)}`}
                        >
                          {student.scores.step4 ?? ""}
                        </div>
                      </td>
                      <td>
                        <div
                          className={`eval-score-box ${getScoreColor(student.scores.step5)}`}
                        >
                          {student.scores.step5 ?? ""}
                        </div>
                      </td>
                      <td>
                        <div
                          className={`eval-score-box ${getScoreColor(student.scores.weekly)}`}
                        >
                          {student.scores.weekly}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : (
        <div
          style={{
            padding: 24,
            textAlign: "center",
            color: "var(--color-text-muted)",
          }}
        >
          {loading ? "Loading data..." : "No data available for this week."}
        </div>
      )}
    </div>
  );
}
