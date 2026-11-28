import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { learningService } from "../../services/learning.service.js";
import "./StudentCourseDetail.css";

// 1. EXPLICIT IMPORTS FOR ICONS
import phase1Img from "../../assets/phases/phase1.png";
import phase2Img from "../../assets/phases/phase2.png";
import phase3Img from "../../assets/phases/phase3.png";
import phase4Img from "../../assets/phases/phase4.png";
import phase5Img from "../../assets/phases/phase5.png";
import defaultImg from "../../assets/phases/default.png";

// 2. HELPER FOR ICONS
function getPhaseIcon(sequenceNumber) {
  const iconMap = {
    1: phase1Img,
    2: phase2Img,
    3: phase3Img,
    4: phase4Img,
    5: phase5Img,
  };
  return iconMap[sequenceNumber] || defaultImg;
}

// 3. HELPER FOR FORMATTING BATCH NAME
function formatBatchName(rawName) {
  if (!rawName) return { month: "Current", year: new Date().getFullYear() };
  const parts = rawName.split("-");
  const monthPart = parts[0]
    ? parts[0].charAt(0).toUpperCase() + parts[0].slice(1).toLowerCase()
    : "Current";
  const yearPart = parts[1] || new Date().getFullYear();
  return { month: monthPart, year: yearPart };
}

export default function StudentCourseDetail() {
  const { batchId } = useParams();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [openPhases, setOpenPhases] = useState({});
  const [openWeeks, setOpenWeeks] = useState({});

  useEffect(() => {
    (async () => {
      try {
        const result = await learningService.getCurriculum(batchId);
        setData(result);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    })();
  }, [batchId]);

  if (loading) return <div className="sc-loading">Loading your course...</div>;
  if (error) return <div className="sc-error">{error}</div>;
  if (!data) return null;

  const togglePhase = (phaseId) => {
    setOpenPhases((prev) => ({ ...prev, [phaseId]: !prev[phaseId] }));
  };

  const toggleWeek = (weekId) => {
    setOpenWeeks((prev) => ({ ...prev, [weekId]: !prev[weekId] }));
  };

  // 4. EXTRACT FORMATTED BATCH INFO
  const rawBatchName = data?.batch_name;
  const { month, year } = formatBatchName(rawBatchName);

  return (
    <div className="sc-page">
      {/* Breadcrumb */}
      <div className="sc-breadcrumb">
        <Link to="/my-batches">🏠 Home</Link>
        <span className="sc-breadcrumb-sep">›</span>
        <span>📖 {data.program_name || data.title}</span>
        <span className="sc-breadcrumb-sep">›</span>
        {/* Example: January Batch */}
        <span className="sc-breadcrumb-current">📅 {month} Batch</span>
      </div>

      {/* Class Banner */}
      <div className="sc-class-banner">
        {/* Example: Class of January 2027 */}
        <h2>
          Class of {month} {year}
        </h2>
        <span className="sc-class-badge">Chart Your Course to Success.</span>
      </div>

      {/* Main Course Header */}
      <div className="sc-course-header">
        <div className="sc-course-icon">📖</div>
        <div className="sc-course-header-text">
          <h1>{data.program_name || data.title}</h1>
          <p>
            {/* Example: Welcome to the class of January 2027 batch dashboard... */}
            Welcome to the class of {month} {year} batch dashboard. On this
            page, you will find all the class related materials. We will be
            using this page to guide you all to follow up with the course.
          </p>
        </div>
      </div>

      {/* Phase List */}
      <div className="sc-phase-list">
        {data.phases.map((phase) => (
          <div key={phase.id} className="sc-phase-card">
            {/* Phase Header */}
            <div
              className="sc-phase-header-layout"
              onClick={() => togglePhase(phase.id)}
            >
              {/* Dynamic Icon */}
              <div className="sc-phase-icon-wrapper">
                <img
                  src={getPhaseIcon(phase.sequence_number)}
                  alt={phase.title}
                  className="sc-phase-image"
                />
              </div>

              {/* Title & Description */}
              <div className="sc-phase-text-content">
                <h3>
                  Phase {phase.sequence_number}: {phase.title}
                </h3>
                {phase.description ? (
                  <p>{phase.description}</p>
                ) : (
                  <p>Phase {phase.sequence_number} description goes here...</p>
                )}
              </div>

              {/* Chevron */}
              <div className="sc-phase-chevron-btn">
                <span className="sc-chevron-icon">
                  {openPhases[phase.id] ? "⌄" : "›"}
                </span>
              </div>
            </div>

            {/* Expanded Curriculum */}
            {openPhases[phase.id] && (
              <div className="sc-phase-curriculum">
                {phase.weeks.map((week) => (
                  <div key={week.id} className="sc-week-item">
                    <button
                      className="sc-week-header"
                      onClick={() => toggleWeek(week.id)}
                    >
                      <span>
                        Week {week.sequence_number}: {week.title}
                      </span>
                      <span>{openWeeks[week.id] ? "−" : "+"}</span>
                    </button>

                    {openWeeks[week.id] && (
                      <div className="sc-week-body">
                        {week.sessions.map((session) => (
                          <div key={session.id} className="sc-session-block">
                            <h4 className="sc-session-title">
                              {session.title}
                            </h4>

                            {/* Video */}
                            <div className="sc-resource-row">
                              <span className="sc-resource-icon">🎥</span>
                              <div>
                                <div className="sc-resource-title">
                                  Class Video / Live Replay
                                </div>
                                <div className="sc-resource-meta">
                                  {session.delivery_type === "live"
                                    ? "Live Session"
                                    : "Recorded"}
                                </div>
                              </div>
                            </div>

                            {/* Lessons */}
                            <div className="sc-lessons-list">
                              {session.lessons.map((lesson) => (
                                <Link
                                  key={lesson.id}
                                  to={`/learning/${batchId}/lessons/${lesson.id}`}
                                  className="sc-lesson-link"
                                >
                                  <div className="sc-lesson-link-left">
                                    <span className="sc-lesson-code">
                                      {phase.sequence_number}.
                                      {week.sequence_number}.
                                      {lesson.sequence_number}
                                    </span>
                                    <span>{lesson.title}</span>
                                  </div>
                                  <span>
                                    {lesson.progress?.status === "completed"
                                      ? "✅"
                                      : "⚪"}
                                  </span>
                                </Link>
                              ))}
                            </div>

                            {/* Checklist */}
                            <div className="sc-checklist-row">
                              <span>☑ Class Checklist & To-Do</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
