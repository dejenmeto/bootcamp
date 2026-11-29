import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../../context/AuthContext.jsx";
import { api } from "../../../services/api.js";
import "./public.css";

export default function Home() {
  const { isAuthenticated } = useAuth();

  // State for dynamic programs
  const [programs, setPrograms] = useState([]);
  const [loadingPrograms, setLoadingPrograms] = useState(true);

  useEffect(() => {
    // Fetch public programs for the landing page
    api
      .get("/programs/public?limit=6")
      .then((data) => setPrograms(data || []))
      .catch((err) => console.error("Failed to load public programs", err))
      .finally(() => setLoadingPrograms(false));
  }, []);

  return (
    <div className="public-page">
      {/* =========================================
          1. HEADER
          ========================================= */}
      <header className="pub-nav">
        <div className="pub-nav-inner">
          <div className="pub-brand">
            <span className="pub-brand-logo">CodeFighter</span>
          </div>
          <nav className="pub-nav-links">
            <a href="#home">Home</a>
            <a href="#programs">Courses</a>
            <a href="#academy">Academy</a>
            <a href="#contact">Contact</a>
          </nav>
          <div className="pub-nav-actions">
            {isAuthenticated ? (
              <Link to="/dashboard" className="pub-btn pub-btn--primary">
                Go to Dashboard
              </Link>
            ) : (
              <>
                <Link to="/login" className="pub-btn pub-btn--ghost">
                  Sign In
                </Link>
                <Link to="/register" className="pub-btn pub-btn--primary">
                  Create An Account
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* =========================================
          2. HERO SECTION & STATS
          ========================================= */}
      <section className="pub-hero" id="home">
        <div className="pub-hero-bg-pattern" />
        <div className="pub-hero-content">
          {/* CodeFighter Orbit Graphic */}
          <div className="pub-orbit-container">
            <div className="pub-orbit-ring pub-orbit-ring--1" />
            <div className="pub-orbit-ring pub-orbit-ring--2" />
            {/* <div className="pub-orbit-center">⚔️</div> */}
            <div className="pub-orbit-center"></div>
            <div className="pub-orbit-node pub-orbit-node--1">⚛️</div>
            <div className="pub-orbit-node pub-orbit-node--2">⚙️</div>
            {/* <div className="pub-orbit-node pub-orbit-node--3">💻</div> */}
            <div className="pub-orbit-node pub-orbit-node--3"></div>
          </div>

          <h1 className="pub-hero-title">
            Fullstack Web
            <br />
            Application
            <br />
            Development Class!
          </h1>
          <p className="pub-hero-subtitle">
            Class will start on <strong>May 22nd, 2027</strong>
          </p>

          <div className="pub-hero-actions">
            <Link to="/register" className="pub-btn pub-btn--hero-primary">
              {/* 🛒 Enroll Now */}
              Enroll Now
            </Link>
            <Link to="/login" className="pub-btn pub-btn--hero-ghost">
              Sign In
            </Link>
          </div>
        </div>

        {/* Hero Stats Overlay */}
        <div className="pub-hero-stats">
          <div className="pub-stat">
            <div className="pub-stat-number">22</div>
            <div className="pub-stat-title">May 22: Class starts</div>
            <p className="pub-stat-desc">
              The May 2027 batch class will start on May 22 at 10:00pm EST. We
              will start our class with the first day orientation session.
            </p>
          </div>
          <div className="pub-stat">
            <div className="pub-stat-number">6</div>
            <div className="pub-stat-title">May 6: Scholarship day</div>
            <p className="pub-stat-desc">
              The scholarship winners for the May 2026 batch will be posted in
              here. It will be inside of the scholarship section below.
            </p>
          </div>
          <div className="pub-stat">
            <div className="pub-stat-number">100</div>
            <div className="pub-stat-title">100 Students</div>
            <p className="pub-stat-desc">
              As we always do when we start a class, 100 students will start
              their journey together with a collective goal of reaching the end
              together.
            </p>
          </div>
        </div>
      </section>

      {/* =========================================
          3. OUR COURSES (Dynamic from Database)
          ========================================= */}
      <section className="pub-courses" id="programs">
        <div className="pub-section-header">
          <h2 className="pub-section-title">Our Courses</h2>
          <p className="pub-section-subtitle">
            Explore our programs and start your journey to proficiency.
          </p>
        </div>

        <div className="pub-courses-grid">
          {loadingPrograms ? (
            <div
              style={{
                gridColumn: "1 / -1",
                textAlign: "center",
                color: "#64748b",
                padding: "40px",
              }}
            >
              Loading courses...
            </div>
          ) : programs.length === 0 ? (
            <div
              style={{
                gridColumn: "1 / -1",
                textAlign: "center",
                color: "#64748b",
                padding: "40px",
              }}
            >
              No programs available at the moment. Check back soon!
            </div>
          ) : (
            programs.map((prog) => (
              <div key={prog.id} className="pub-course-card">
                <div className="pub-course-header">
                  <div className="pub-course-icon">📚</div>
                  <h3 className="pub-course-title">{prog.name}</h3>
                </div>

                <p className="pub-course-desc">
                  {prog.description ||
                    "Learn the skills you need to succeed in today's tech industry."}
                </p>

                <div className="pub-course-meta">
                  <span>
                    ⏱{" "}
                    {prog.duration_weeks
                      ? `${prog.duration_weeks} Weeks`
                      : "Flexible"}
                  </span>
                  <span>
                    📍{" "}
                    {prog.delivery_mode
                      ? prog.delivery_mode.replace("_", " ")
                      : "Online"}
                  </span>
                </div>

                <div className="pub-course-actions">
                  <Link
                    to={`/apply/${prog.code}`}
                    className="pub-btn pub-btn--primary"
                    style={{ width: "100%" }}
                  >
                    Apply Now
                  </Link>
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      {/* =========================================
          4. PRICING & PHASES
          ========================================= */}
      <section className="pub-pricing" id="academy">
        <div className="pub-section-header">
          <h2 className="pub-section-title">CodeFighter Academy</h2>
          <div className="pub-section-divider" />
        </div>

        <div className="pub-pricing-grid">
          {/* Left Column: Pricing Plans */}
          <div className="pub-pricing-plans">
            <div className="pub-card pub-card--pricing">
              <h3 className="pub-pricing-title">In-class students</h3>
              <div className="pub-pricing-amount">
                <span className="pub-price-old">$2400</span>
                <span className="pub-price-new">$1530</span>
                <span className="pub-price-type">One - Time Payment</span>
              </div>
              <ul className="pub-feature-list">
                <li>✓ Full program access</li>
                <li>✓ All phases included</li>
                <li>✓ Material Access + Live sessions</li>
                <li>✓ Instructor-led classes</li>
                <li>✓ Instructor-led group sessions</li>
              </ul>
              <div className="pub-pricing-discount">
                * 25% discount for one time payment + extra 15% discount that
                ends on May 1
              </div>
              <Link to="/register" className="pub-btn pub-btn--outline-full">
                🛒 Add to Cart
              </Link>
            </div>

            <div className="pub-card pub-card--pricing pub-card--dark">
              <h3 className="pub-pricing-title">Material Access Only</h3>
              <div className="pub-pricing-amount">
                <span className="pub-price-old">$1200</span>
                <span className="pub-price-new">$765</span>
                <span className="pub-price-type">One - Time Payment</span>
              </div>
              <ul className="pub-feature-list">
                <li>✓ All phases bundle</li>
                <li>✓ Self paced learning</li>
              </ul>
              <div className="pub-pricing-discount">
                * 25% discount for one time payment + extra 15% discount that
                ends on May 1
              </div>
              <Link to="/register" className="pub-btn pub-btn--outline-full">
                🛒 Add to Cart
              </Link>
            </div>
          </div>

          {/* Right Column: Next Class Phases */}
          <div className="pub-next-class">
            <h2 className="pub-next-class-title">
              Next class will start on May 22nd, 2027
            </h2>
            <p className="pub-next-class-desc">
              Learn to build a AI Powered Application from the ground up,
              starting with the fundamentals and advancing to the deployment of
              an enterprise-scale application.
            </p>

            <div className="pub-phase-list">
              <div className="pub-phase-item">
                <div className="pub-phase-icon">📘</div>
                <div className="pub-phase-content">
                  <h4>
                    Phase 1: Building static websites using HTML, CSS &
                    Bootstrap
                  </h4>
                  <p>Learn about the underlying structure of the web.</p>
                  <div className="pub-phase-pricing">
                    <span>
                      Material access only price: <del>$300</del>{" "}
                      <strong>$255</strong>
                    </span>
                    <span>
                      Class access price: <del>$600</del> <strong>$510</strong>
                    </span>
                  </div>
                </div>
              </div>

              <div className="pub-phase-item">
                <div className="pub-phase-icon">📘</div>
                <div className="pub-phase-content">
                  <h4>Phase 2: Learn coding with JavaScript</h4>
                  <p>Learn programming fundamentals using JavaScript.</p>
                  <div className="pub-phase-pricing">
                    <span>
                      Material access only price: <del>$300</del>{" "}
                      <strong>$255</strong>
                    </span>
                    <span>
                      Class access price: <del>$600</del> <strong>$510</strong>
                    </span>
                  </div>
                </div>
              </div>

              <div className="pub-phase-item">
                <div className="pub-phase-icon">📘</div>
                <div className="pub-phase-content">
                  <h4>Phase 3: Node, Express, MySQL and React.js</h4>
                  <p>Learn the backend side of application development.</p>
                </div>
              </div>

              <div className="pub-phase-item">
                <div className="pub-phase-icon">📘</div>
                <div className="pub-phase-content">
                  <h4>Phase 4: AI Powered Application Development</h4>
                  <p>
                    Learn how to convert your application into an intelligent
                    one by connecting it with AI models.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================
          5. CLASS SCHEDULE
          ========================================= */}
      <section className="pub-schedule">
        <div className="pub-section-header">
          <h2 className="pub-section-title">Class Schedule</h2>
          <p className="pub-section-subtitle">
            The schedule shows live classes and group sessions in multiple time
            zones.
          </p>
        </div>

        <div className="pub-schedule-grid">
          <div className="pub-schedule-card">
            <div className="pub-schedule-badge pub-schedule-badge--live">
              ● Live Classes
            </div>
            <h4>Friday & Saturday</h4>
            <ul className="pub-time-list">
              <li>
                <span>EST</span> 1:00 PM - 3:00 PM
              </li>
              <li>
                <span>PST</span> 10:00 AM - 12:00 PM
              </li>
              <li>
                <span>EAT</span> 8:00 PM - 10:00 PM
              </li>
              <li>
                <span>ETH-LT</span> 2:00 - 4:00 PM
              </li>
            </ul>
          </div>

          <div className="pub-schedule-card">
            <div className="pub-schedule-badge">Group 1</div>
            <h4>Mon & Wed</h4>
            <ul className="pub-time-list">
              <li>
                <span>EST</span> 10:00 AM - 12:00 PM
              </li>
              <li>
                <span>PST</span> 7:00 AM - 9:00 AM
              </li>
              <li>
                <span>EAT</span> 5:00 PM - 7:00 PM
              </li>
              <li>
                <span>ETH-LT</span> 11:00 AM - 1:00 PM
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* =========================================
          6. THE 5 STEP WEEK
          ========================================= */}
      <section className="pub-5step">
        <div className="pub-5step-content">
          <h2 className="pub-5step-title">The five step week we follow</h2>
          <p className="pub-5step-desc">
            These five steps have been refined and perfected across numerous
            cohorts to accelerate students journey to proficiency.
          </p>
          <div className="pub-5step-list">
            <div className="pub-5step-item">
              <span className="pub-5step-number">1</span>
              <span className="pub-5step-text">Watch the lecture videos</span>
            </div>
            <div className="pub-5step-item">
              <span className="pub-5step-number">2</span>
              <span className="pub-5step-text">
                Attend the live discussion sessions
              </span>
            </div>
            <div className="pub-5step-item">
              <span className="pub-5step-number">3</span>
              <span className="pub-5step-text">
                Complete the checklist items of the week
              </span>
            </div>
            <div className="pub-5step-item">
              <span className="pub-5step-number">4</span>
              <span className="pub-5step-text">
                Work on the weekly exercises
              </span>
            </div>
            <div className="pub-5step-item">
              <span className="pub-5step-number">5</span>
              <span className="pub-5step-text">
                Attend the group discussion sessions
              </span>
            </div>
          </div>
        </div>
        <div className="pub-5step-graphic">
          <div className="pub-5step-circle">
            <span>THE</span>
            <span className="pub-5step-big">5 STEP</span>
            <span>WEEK</span>
          </div>
        </div>
      </section>

      {/* =========================================
          7. GALLERY (CodeFighter Moments)
          ========================================= */}
      <section className="pub-gallery">
        <div className="pub-gallery-grid">
          <div className="pub-gallery-item pub-gallery-item--placeholder">
            <span>Insert Photo 1 (Office)</span>
          </div>
          <div className="pub-gallery-item pub-gallery-item--placeholder">
            <span>Insert Photo 2 (Team)</span>
          </div>
          <div className="pub-gallery-item pub-gallery-item--placeholder">
            <span>Insert Photo 3 (Class)</span>
          </div>
          <div className="pub-gallery-item pub-gallery-item--placeholder">
            <span>Insert Photo 4 (CodeFighter Logo)</span>
          </div>
        </div>
      </section>

      {/* =========================================
          8. CONTACT US
          ========================================= */}
      <section className="pub-contact" id="contact">
        <div className="pub-section-header">
          <h2 className="pub-section-title">Contact Us</h2>
          <div className="pub-section-divider" />
        </div>

        <div className="pub-contact-grid">
          <div className="pub-contact-card">
            <div className="pub-contact-icon">✉️</div>
            <h4>Support</h4>
            <p>dejenmeto@gmail.com</p>
          </div>
          <div className="pub-contact-card">
            <div className="pub-contact-icon">📞</div>
            <h4>Phone</h4>
            <p>(+251) 990749862</p>
          </div>
          <div className="pub-contact-card">
            <div className="pub-contact-icon">🏢</div>
            <h4>Head Quarter</h4>
            <p>Addis Ababa Ethiopia</p>
          </div>
        </div>
      </section>

      {/* =========================================
          9. FOOTER
          ========================================= */}
      <footer className="pub-footer">
        <div className="pub-footer-inner">
          <div className="pub-footer-brand">CodeFighter</div>
          <div className="pub-footer-links">
            <a href="#user-agreement">User Agreement</a>
            <a href="#privacy-policy">Privacy Policy</a>
          </div>
          <div className="pub-footer-socials">
            <span>f</span>
            <span>📷</span>
            <span>▶</span>
            <span>🎵</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
