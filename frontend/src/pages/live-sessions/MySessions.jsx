import { useEffect, useState } from "react";
import { liveSessionService } from "../../services/live-session.service.js";
import { useAuth } from "../../context/AuthContext.jsx";
import AttendanceModal from "./AttendanceModal.jsx"; // Make sure this path is correct based on your folder structure
import "./LiveSessions.css";

function groupByDay(sessions) {
  const groups = new Map();
  for (const s of sessions) {
    const d = new Date(s.starts_at);
    const key = d.toISOString().slice(0, 10);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(s);
  }
  return [...groups.entries()].sort(([a], [b]) => a.localeCompare(b));
}

function formatTime(iso) {
  return new Date(iso).toLocaleTimeString(undefined, {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatDayLabel(isoKey) {
  const d = new Date(isoKey + "T00:00:00");
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(today.getDate() + 1);
  const day = new Date(d);
  day.setHours(0, 0, 0, 0);

  if (day.getTime() === today.getTime()) return "Today";
  if (day.getTime() === tomorrow.getTime()) return "Tomorrow";
  return d.toLocaleDateString(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
  });
}

export default function MySessions() {
  const { user, roles } = useAuth();
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [attendanceTarget, setAttendanceTarget] = useState(null);

  // Determine if the current user is staff (can mark attendance)
  const isStaff = roles.some((r) =>
    ["super_admin", "instructor", "mentor"].includes(r),
  );

  useEffect(() => {
    (async () => {
      try {
        const list = await liveSessionService.upcoming();
        setSessions(list);
      } catch (err) {
        setError(err.message ?? "Failed to load sessions");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const upcoming = sessions.filter(
    (s) => s.status !== "cancelled" && new Date(s.ends_at) > new Date(),
  );
  const past = sessions
    .filter(
      (s) => new Date(s.ends_at) <= new Date() || s.status === "cancelled",
    )
    .slice(0, 10);

  const upcomingGroups = groupByDay(upcoming);

  return (
    <div className="ls-page">
      <div className="ls-container">
        <h1 className="ls-page-title">Upcoming classes</h1>
        <p className="ls-page-subtitle">
          Live sessions from your enrolled batches.
        </p>

        {error && <div className="ls-alert ls-alert--error">{error}</div>}

        {loading ? (
          <div className="ls-empty">Loading your classes…</div>
        ) : sessions.length === 0 ? (
          <div className="ls-empty">
            No live sessions scheduled. Once your batch has classes, they'll
            appear here.
          </div>
        ) : (
          <>
            {upcomingGroups.length === 0 ? (
              <div className="ls-empty">No upcoming sessions.</div>
            ) : (
              upcomingGroups.map(([dayKey, list]) => (
                <div key={dayKey} className="ls-upcoming-group">
                  <h2 className="ls-upcoming-group-title">
                    {formatDayLabel(dayKey)}
                  </h2>
                  <div className="ls-upcoming-list">
                    {list.map((s) => {
                      const start = new Date(s.starts_at);
                      const joinable =
                        s.status === "live" ||
                        (Date.now() >= start.getTime() - 15 * 60 * 1000 &&
                          Date.now() <= new Date(s.ends_at).getTime());

                      return (
                        <div key={s.id} className="ls-upcoming-card">
                          <div className="ls-upcoming-date">
                            <div className="ls-upcoming-date-month">
                              {start.toLocaleString(undefined, {
                                month: "short",
                              })}
                            </div>
                            <div className="ls-upcoming-date-day">
                              {start.getDate()}
                            </div>
                          </div>

                          <div className="ls-upcoming-body">
                            <h3 className="ls-upcoming-title">{s.title}</h3>
                            <div className="ls-upcoming-meta">
                              {formatTime(s.starts_at)} –{" "}
                              {formatTime(s.ends_at)}
                              {" · "}
                              {s.batch_name}
                            </div>
                            {s.my_attendance && (
                              <div
                                className="ls-upcoming-meta"
                                style={{ marginTop: 4 }}
                              >
                                Your attendance:{" "}
                                <strong>{s.my_attendance}</strong>
                              </div>
                            )}

                            <div className="ls-upcoming-actions">
                              {/* Join Button (Everyone) */}
                              {joinable && s.meeting_url ? (
                                <a
                                  href={s.meeting_url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="ls-join-btn"
                                >
                                  ▶ Join class
                                </a>
                              ) : (
                                <button
                                  className="ls-join-btn ls-join-btn--muted"
                                  disabled
                                >
                                  {s.meeting_url
                                    ? "Join link unlocks 15 min before"
                                    : "No join link"}
                                </button>
                              )}

                              {/* Attendance Button (Staff Only) */}
                              {isStaff && s.status !== "cancelled" && (
                                <button
                                  className="ls-join-btn"
                                  style={{
                                    background: "var(--color-surface)",
                                    color: "var(--color-text)",
                                    border:
                                      "1px solid var(--color-border-strong)",
                                  }}
                                  onClick={() => setAttendanceTarget(s)}
                                >
                                  Mark Attendance
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))
            )}

            {past.length > 0 && (
              <div className="ls-upcoming-group">
                <h2 className="ls-upcoming-group-title">Past sessions</h2>
                <div className="ls-upcoming-list">
                  {past.map((s) => (
                    <div key={s.id} className="ls-upcoming-card">
                      <div
                        className="ls-upcoming-date"
                        style={{ background: "var(--color-bg)" }}
                      >
                        <div
                          className="ls-upcoming-date-month"
                          style={{ color: "var(--color-text-muted)" }}
                        >
                          {new Date(s.starts_at).toLocaleString(undefined, {
                            month: "short",
                          })}
                        </div>
                        <div
                          className="ls-upcoming-date-day"
                          style={{ color: "var(--color-text-muted)" }}
                        >
                          {new Date(s.starts_at).getDate()}
                        </div>
                      </div>
                      <div className="ls-upcoming-body">
                        <h3 className="ls-upcoming-title">{s.title}</h3>
                        <div className="ls-upcoming-meta">
                          {s.status === "cancelled"
                            ? "Cancelled"
                            : `${formatTime(s.starts_at)} – ${formatTime(s.ends_at)}`}
                          {" · "}
                          {s.batch_name}
                          {s.my_attendance && ` · ${s.my_attendance}`}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Attendance Modal */}
      {attendanceTarget && (
        <AttendanceModal
          session={attendanceTarget}
          onClose={() => setAttendanceTarget(null)}
        />
      )}
    </div>
  );
}
