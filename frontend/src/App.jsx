import { useCallback, useEffect, useState } from "react";
import "./App.css";

const API_URL = "http://127.0.0.1:8000";
const USER_ID = 5;

const coursesData = [
  {
    id: 1,
    title: "Advanced Python for AI",
    level: "Advanced",
    icon: "🐍",
    description:
      "Master advanced Python programming concepts used in artificial intelligence applications.",
    lessons: [
      {
        id: 1,
        title: "Introduction to Advanced Python",
        description:
          "Learn the foundations of advanced Python programming for AI applications.",
      },
      {
        id: 2,
        title: "Python for Data Processing",
        description:
          "Learn how Python can be used to process and prepare data for AI systems.",
      },
      {
        id: 3,
        title: "Python for AI Applications",
        description:
          "Explore how Python programming is applied in artificial intelligence projects.",
      },
    ],
  },
  {
    id: 2,
    title: "Deep Learning",
    level: "Advanced",
    icon: "🧠",
    description:
      "Learn deep learning concepts, neural networks and modern AI techniques.",
    lessons: [
      {
        id: 1,
        title: "Introduction to Deep Learning",
        description:
          "Understand the fundamentals of deep learning and neural networks.",
      },
      {
        id: 2,
        title: "Neural Networks",
        description:
          "Learn how neural networks work and how they are trained.",
      },
      {
        id: 3,
        title: "Deep Learning Applications",
        description:
          "Explore practical applications of deep learning in AI systems.",
      },
    ],
  },
];

function App() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const [recommendationData, setRecommendationData] = useState(null);
  const [recommendationError, setRecommendationError] = useState("");

  const [activePage, setActivePage] = useState("Dashboard");
  const [selectedCourse, setSelectedCourse] = useState(null);
  const [completedLessons, setCompletedLessons] = useState({});
  const [savingLesson, setSavingLesson] = useState("");
  const [progressLoading, setProgressLoading] = useState(true);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(
        `${API_URL}/personalized/${USER_ID}`
      );

      if (!response.ok) {
        throw new Error("Backend request failed");
      }

      const result = await response.json();
      setData(result);
    } catch (err) {
      console.error("Dashboard error:", err);
      setError("Backend Connection Error");
    } finally {
      setLoading(false);
    }
  }, []);

  const loadRecommendations = useCallback(async () => {
    setRecommendationError("");

    try {
      const response = await fetch(
        `${API_URL}/recommendations/${USER_ID}`
      );

      if (!response.ok) {
        throw new Error("Could not load recommendations");
      }

      const result = await response.json();
      setRecommendationData(result);
    } catch (err) {
      console.error("Recommendations error:", err);
      setRecommendationError(
        "Could not load AI recommendations."
      );
    }
  }, []);

  const loadSavedProgress = useCallback(async () => {
    setProgressLoading(true);

    try {
      const results = await Promise.all(
        coursesData.map(async (course) => {
          const response = await fetch(
            `${API_URL}/progress/${USER_ID}/${course.id}`
          );

          if (!response.ok) {
            throw new Error(
              `Could not load progress for ${course.title}`
            );
          }

          const result = await response.json();

          return {
            courseId: course.id,
            lessonIds: result.completed_lesson_ids || [],
          };
        })
      );

      const progressMap = {};

      results.forEach(({ courseId, lessonIds }) => {
        progressMap[courseId] = lessonIds;
      });

      setCompletedLessons(progressMap);
    } catch (err) {
      console.error("Progress loading error:", err);
    } finally {
      setProgressLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
    loadSavedProgress();
    loadRecommendations();
  }, [
    loadDashboard,
    loadSavedProgress,
    loadRecommendations,
  ]);

  const getCourseProgress = (courseId) => {
    const course = coursesData.find(
      (item) => item.id === courseId
    );

    if (!course) return 0;

    const completed = completedLessons[courseId] || [];

    return Math.round(
      (completed.length / course.lessons.length) * 100
    );
  };

  const isLessonCompleted = (courseId, lessonId) =>
    completedLessons[courseId]?.includes(lessonId) || false;

  const completeLesson = async (courseId, lessonId) => {
    const lessonKey = `${courseId}-${lessonId}`;

    if (
      isLessonCompleted(courseId, lessonId) ||
      savingLesson
    ) {
      return;
    }

    setSavingLesson(lessonKey);

    try {
      const response = await fetch(
        `${API_URL}/progress/${USER_ID}/${courseId}/lesson/${lessonId}`,
        { method: "POST" }
      );

      if (!response.ok) {
        const message = await response.text();
        throw new Error(message || "Could not save lesson");
      }

      const result = await response.json();

      if (result.status !== "success") {
        throw new Error("Unexpected backend response");
      }

      setCompletedLessons((previous) => {
        const current = previous[courseId] || [];

        if (current.includes(lessonId)) {
          return previous;
        }

        return {
          ...previous,
          [courseId]: [...current, lessonId],
        };
      });

      // Update AI recommendations after completing a lesson.
      await loadRecommendations();
    } catch (err) {
      console.error("Lesson completion error:", err);

      alert(
        "Could not save your progress. Check that the backend is running and try again."
      );
    } finally {
      setSavingLesson("");
    }
  };

  const openCourse = (course) => {
    if (!course) return;

    setSelectedCourse(course);
    setActivePage("Course");
  };

  const goToPage = (page) => {
    setActivePage(page);

    if (page !== "Course") {
      setSelectedCourse(null);
    }
  };

  const backToCourses = () => {
    setSelectedCourse(null);
    setActivePage("Courses");
  };

  const userName = data?.user?.name || "jawad";
  const userInitial = userName.charAt(0).toUpperCase();

  const recommendedCourses = Array.isArray(
    recommendationData?.recommended_courses
  )
    ? recommendationData.recommended_courses
    : Array.isArray(data?.recommended_courses)
      ? data.recommended_courses
      : [];

  const performance = {
    average_score:
      recommendationData?.average_score ??
      data?.performance?.average_score ??
      0,

    completion_rate:
      recommendationData?.completion_rate ??
      data?.performance?.completion_rate ??
      0,

    learning_score:
      recommendationData?.learning_score ??
      data?.performance?.learning_score ??
      0,
  };

  const recommendedLevel =
    recommendationData?.recommended_level ||
    data?.recommended_level ||
    "Beginner";

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="loading-card">
          <div className="loading-icon">✦</div>
          <h2>EduAI</h2>
          <p>
            Loading your personalized learning space...
          </p>

          <div className="loading-bar">
            <div />
          </div>
        </div>
      </div>
    );
  }

  if (error || !data?.user) {
    return (
      <div className="error-screen">
        <div className="error-box">
          <div className="error-icon">⚠️</div>
          <h1>Backend Connection Error</h1>
          <p>Make sure FastAPI is running at:</p>
          <strong>{API_URL}</strong>

          <button onClick={loadDashboard}>
            Try Again
          </button>
        </div>
      </div>
    );
  }

  const pageTitle =
    activePage === "Course"
      ? selectedCourse?.title || "Course"
      : activePage === "Progress"
        ? "My Progress"
        : activePage === "AI"
          ? "AI Recommendations"
          : activePage;

  return (
    <div className="dashboard">
      {/* LEFT SIDEBAR */}
      <aside className="sidebar">
        <div className="logo">
          <div className="logo-icon">✦</div>

          <div className="logo-text">
            <h2>EduAI</h2>
            <span>Personalized Learning</span>
          </div>
        </div>

        <nav className="navigation">
          <button
            className={`nav-item ${
              activePage === "Dashboard" ? "active" : ""
            }`}
            onClick={() => goToPage("Dashboard")}
          >
            <span className="nav-icon">🏠</span>
            <span>Dashboard</span>
          </button>

          <button
            className={`nav-item ${
              activePage === "Courses" ||
              activePage === "Course"
                ? "active"
                : ""
            }`}
            onClick={() => goToPage("Courses")}
          >
            <span className="nav-icon">📚</span>
            <span>Courses</span>
          </button>

          <button
            className={`nav-item ${
              activePage === "Progress" ? "active" : ""
            }`}
            onClick={() => goToPage("Progress")}
          >
            <span className="nav-icon">📊</span>
            <span>My Progress</span>
          </button>

          <button
            className={`nav-item ${
              activePage === "AI" ? "active" : ""
            }`}
            onClick={() => goToPage("AI")}
          >
            <span className="nav-icon">🤖</span>
            <span>AI Recommendations</span>
          </button>
        </nav>

        <div className="sidebar-bottom">
          <div className="student-mini">
            <div className="avatar">{userInitial}</div>

            <div className="student-info">
              <strong>{userName}</strong>
              <span>Student</span>
            </div>
          </div>

          <button
            className="logout"
            onClick={() =>
              alert("Logout feature will be connected later.")
            }
          >
            <span>🚪</span>
            Logout
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="main-content">
        {/* TOP NAVIGATION */}
        <header className="topbar">
          <div className="topbar-brand">
            <div className="topbar-logo">✦</div>

            <div>
              <h2>EduAI</h2>
              <span>PERSONALIZED LEARNING</span>
            </div>
          </div>

          <nav className="top-navigation">
            <button
              className={`top-nav-item ${
                activePage === "Dashboard" ? "active" : ""
              }`}
              onClick={() => goToPage("Dashboard")}
            >
              <span>⌂</span>
              Dashboard
            </button>

            <button
              className={`top-nav-item ${
                activePage === "Courses" ||
                activePage === "Course"
                  ? "active"
                  : ""
              }`}
              onClick={() => goToPage("Courses")}
            >
              <span>▤</span>
              Courses
            </button>

            <button
              className={`top-nav-item ${
                activePage === "Progress" ? "active" : ""
              }`}
              onClick={() => goToPage("Progress")}
            >
              <span>◷</span>
              Progress
            </button>

            <button
              className={`top-nav-item ${
                activePage === "AI" ? "active" : ""
              }`}
              onClick={() => goToPage("AI")}
            >
              <span>✧</span>
              AI Assistant
            </button>
          </nav>

          <div className="top-actions">
            <button
              className="refresh-btn"
              onClick={() => {
                loadDashboard();
                loadSavedProgress();
                loadRecommendations();
              }}
              title="Refresh"
            >
              ↻
            </button>

            <div className="profile">
              <div className="profile-avatar">
                {userInitial}
              </div>

              <div className="profile-info">
                <strong>{userName}</strong>
                <span>Student</span>
              </div>
            </div>
          </div>
        </header>

        {/* PAGE HEADING */}
        <section className="page-heading">
          <div>
            <span className="eyebrow">
              {activePage === "Dashboard"
                ? "YOUR PERSONAL LEARNING SPACE"
                : activePage === "Courses" ||
                    activePage === "Course"
                  ? "YOUR LEARNING JOURNEY"
                  : activePage === "Progress"
                    ? "YOUR ACHIEVEMENTS"
                    : "SMART LEARNING"}
            </span>

            <h1>{pageTitle}</h1>

            <p>
              Welcome back, {userName}. Keep moving forward.
            </p>
          </div>

          <div className="heading-sparkle">✧</div>
        </section>

        {/* DASHBOARD */}
        {activePage === "Dashboard" && (
          <>
            <div className="dashboard-layout">
              <div className="dashboard-main-column">
                <section className="welcome-card">
                  <div className="welcome-copy">
                    <span className="welcome-label">
                      ✦ YOUR JOURNEY, YOUR PACE
                    </span>

                    <h2>
                      Learn something
                      <br />
                      amazing today.
                    </h2>

                    <p>
                      Your AI-powered learning space adapts to
                      your progress and helps you take the next
                      step.
                    </p>

                    <button
                      className="hero-button"
                      onClick={() => goToPage("Courses")}
                    >
                      Explore Courses <span>→</span>
                    </button>
                  </div>

                  <div className="welcome-illustration">
                    <div className="orbit orbit-one" />
                    <div className="orbit orbit-two" />
                    <div className="robot-circle">🤖</div>
                    <span className="floating-icon float-one">
                      ✦
                    </span>
                    <span className="floating-icon float-two">
                      ✧
                    </span>
                    <span className="floating-tag tag-one">
                      AI ✨
                    </span>
                    <span className="floating-tag tag-two">
                      Learn
                    </span>
                  </div>
                </section>

                {/* PERFORMANCE STATS */}
                <section className="stats">
                  <div className="stat-card">
                    <div className="stat-top">
                      <span>Average Score</span>
                      <div className="stat-icon blue">◎</div>
                    </div>

                    <h2>{performance.average_score}%</h2>

                    <div className="progress">
                      <div
                        style={{
                          width: `${Math.min(
                            100,
                            Math.max(
                              0,
                              performance.average_score
                            )
                          )}%`,
                        }}
                      />
                    </div>

                    <small>
                      Overall academic performance
                    </small>
                  </div>

                  <div className="stat-card">
                    <div className="stat-top">
                      <span>Completion Rate</span>
                      <div className="stat-icon green">✓</div>
                    </div>

                    <h2>{performance.completion_rate}%</h2>

                    <div className="progress">
                      <div
                        style={{
                          width: `${Math.min(
                            100,
                            Math.max(
                              0,
                              performance.completion_rate
                            )
                          )}%`,
                        }}
                      />
                    </div>

                    <small>
                      Course activities completed
                    </small>
                  </div>

                  <div className="stat-card">
                    <div className="stat-top">
                      <span>Learning Score</span>
                      <div className="stat-icon purple">✦</div>
                    </div>

                    <h2>{performance.learning_score}</h2>
                    <div className="score-badge">
                      AI Calculated Score
                    </div>

                    <small>
                      Based on performance and completion
                    </small>
                  </div>
                </section>

                {/* AI RECOMMENDATION SUMMARY */}
                <section className="ai-card">
                  <div className="ai-icon">🤖</div>

                  <div className="ai-content">
                    <span>AI LEARNING ASSISTANT</span>
                    <h2>
                      Your personalized recommendation
                    </h2>

                    <p>
                      Based on your current performance, our AI
                      system recommends the{" "}
                      <strong>{recommendedLevel}</strong>{" "}
                      learning level for you.
                    </p>
                  </div>

                  <div className="ai-level">
                    {recommendedLevel}
                  </div>
                </section>

                {/* RECOMMENDED COURSES */}
                <section className="courses-section">
                  <div className="section-heading">
                    <div>
                      <span>PERSONALIZED FOR YOU</span>
                      <h2>Recommended Courses</h2>
                    </div>

                    <button
                      className="view-all"
                      onClick={() => goToPage("Courses")}
                    >
                      View All →
                    </button>
                  </div>

                  <div className="course-grid">
                    {recommendedCourses.map((course) => {
                      const localCourse = coursesData.find(
                        (item) => item.id === course.id
                      );

                      return (
                        <div
                          className="course-card"
                          key={course.id}
                        >
                          <div className="course-image">
                            {localCourse?.icon || "📚"}
                          </div>

                          <div className="course-body">
                            <span className="course-level">
                              {course.level || recommendedLevel}
                            </span>

                            <h3>{course.title}</h3>

                            <p>
                              Personalized course selected
                              based on your performance.
                            </p>

                            <div className="course-footer">
                              <span>✦ AI Recommended</span>

                              <button
                                onClick={() =>
                                  openCourse(localCourse)
                                }
                                disabled={!localCourse}
                              >
                                Start Course →
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {recommendedCourses.length === 0 && (
                    <p className="loading-message">
                      No recommended courses are available yet.
                    </p>
                  )}
                </section>
              </div>

              {/* RIGHT SIDEBAR */}
              <aside className="dashboard-side-column">
                <section className="profile-card">
                  <div className="side-card-heading">
                    <h3>Your learning profile</h3>
                    <span className="online-dot" />
                  </div>

                  <div className="large-avatar">
                    {userInitial}
                  </div>

                  <h3 className="profile-name">
                    {userName}
                  </h3>

                  <p>Personalized learner</p>

                  <div className="level-badge">
                    ✦ {recommendedLevel} Level
                  </div>
                </section>

                <section className="profile-card progress-summary">
                  <div className="side-card-heading">
                    <h3>Course progress</h3>
                    <span className="summary-icon">◷</span>
                  </div>

                  <div
                    className="progress-ring"
                    style={{
                      "--progress-value": `${
                        Math.round(
                          coursesData.reduce(
                            (sum, course) =>
                              sum +
                              getCourseProgress(course.id),
                            0
                          ) / coursesData.length
                        )
                      }%`,
                    }}
                  >
                    <div className="progress-ring-inner">
                      <strong>
                        {Math.round(
                          coursesData.reduce(
                            (sum, course) =>
                              sum +
                              getCourseProgress(course.id),
                            0
                          ) / coursesData.length
                        )}
                        %
                      </strong>

                      <span>Overall progress</span>
                    </div>
                  </div>

                  <p className="summary-caption">
                    Keep learning to reach your next goal.
                  </p>

                  <button
                    className="secondary-button"
                    onClick={() => goToPage("Progress")}
                  >
                    View My Progress →
                  </button>
                </section>
              </aside>
            </div>
          </>
        )}

        {/* COURSES PAGE */}
        {activePage === "Courses" && (
          <section className="page-section">
            <div className="section-intro">
              <span className="eyebrow">
                YOUR LEARNING PATH
              </span>

              <h2>Continue Learning</h2>

              <p>
                Explore your personalized courses and make
                progress in your AI learning journey.
              </p>
            </div>

            {progressLoading && (
              <p className="loading-message">
                Loading saved progress...
              </p>
            )}

            <div className="course-grid">
              {coursesData.map((course) => {
                const progress = getCourseProgress(course.id);

                return (
                  <div
                    className="course-card"
                    key={course.id}
                  >
                    <div className="course-image">
                      {course.icon}
                    </div>

                    <div className="course-body">
                      <span className="course-level">
                        {course.level}
                      </span>

                      <h3>{course.title}</h3>
                      <p>{course.description}</p>

                      <div className="course-progress-label">
                        <span>Course Progress</span>
                        <strong>{progress}%</strong>
                      </div>

                      <div className="progress">
                        <div
                          style={{ width: `${progress}%` }}
                        />
                      </div>

                      <button
                        className="large-course-button"
                        onClick={() => openCourse(course)}
                      >
                        {progress === 100
                          ? "Review Course →"
                          : "Start Learning →"}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* SINGLE COURSE AND LESSONS */}
        {activePage === "Course" && selectedCourse && (
          <section className="page-section">
            <div className="course-banner">
              <span>✦ COURSE CONTENT</span>

              <h2>
                {selectedCourse.icon} {selectedCourse.title}
              </h2>

              <p>
                Complete each lesson to increase your course
                progress.
              </p>
            </div>

            <section className="progress-panel course-progress-panel">
              <div className="course-progress-label">
                <strong>Course Progress</strong>

                <strong className="progress-number">
                  {getCourseProgress(selectedCourse.id)}%
                </strong>
              </div>

              <div className="progress">
                <div
                  style={{
                    width: `${getCourseProgress(
                      selectedCourse.id
                    )}%`,
                  }}
                />
              </div>

              <p className="progress-description">
                {completedLessons[selectedCourse.id]?.length ||
                  0}{" "}
                of {selectedCourse.lessons.length} lessons
                completed
              </p>
            </section>

            <div className="lessons-list">
              {selectedCourse.lessons.map((lesson) => {
                const completed = isLessonCompleted(
                  selectedCourse.id,
                  lesson.id
                );

                const isSaving =
                  savingLesson ===
                  `${selectedCourse.id}-${lesson.id}`;

                return (
                  <article
                    className="lesson-card"
                    key={lesson.id}
                  >
                    <div className="lesson-details">
                      <span className="lesson-label">
                        LESSON {lesson.id}
                      </span>

                      <h3>{lesson.title}</h3>
                      <p>{lesson.description}</p>

                      <span
                        className={`lesson-status ${
                          completed ? "completed" : "pending"
                        }`}
                      >
                        {completed
                          ? "☑ Completed"
                          : "◷ Not completed"}
                      </span>
                    </div>

                    <button
                      className={`lesson-button ${
                        completed ? "is-completed" : ""
                      }`}
                      disabled={
                        completed || Boolean(savingLesson)
                      }
                      onClick={() =>
                        completeLesson(
                          selectedCourse.id,
                          lesson.id
                        )
                      }
                    >
                      {completed
                        ? "✓ Completed"
                        : isSaving
                          ? "Saving..."
                          : "Complete Lesson"}
                    </button>
                  </article>
                );
              })}
            </div>

            <button
              className="back-button"
              onClick={backToCourses}
            >
              ← Back to Courses
            </button>
          </section>
        )}

        {/* PROGRESS PAGE */}
        {activePage === "Progress" && (
          <section className="page-section">
            <div className="section-intro">
              <span className="eyebrow">
                YOUR ACHIEVEMENTS
              </span>

              <h2>My Learning Progress</h2>

              <p>
                Your progress is loaded from the backend
                database.
              </p>
            </div>

            {progressLoading ? (
              <p className="loading-message">
                Loading saved progress...
              </p>
            ) : (
              <div className="course-grid">
                {coursesData.map((course) => {
                  const completedCount =
                    completedLessons[course.id]?.length || 0;

                  const progress = getCourseProgress(course.id);

                  return (
                    <div
                      className="course-card"
                      key={course.id}
                    >
                      <div className="course-image">
                        {course.icon}
                      </div>

                      <div className="course-body">
                        <span className="course-level">
                          {course.level}
                        </span>

                        <h3>{course.title}</h3>

                        <h2 className="progress-big-number">
                          {progress}%
                        </h2>

                        <div className="progress">
                          <div
                            style={{ width: `${progress}%` }}
                          />
                        </div>

                        <p>
                          {completedCount} of{" "}
                          {course.lessons.length} lessons
                          completed
                        </p>

                        <button
                          className="large-course-button"
                          onClick={() => openCourse(course)}
                        >
                          {progress === 100
                            ? "Review Course →"
                            : "Continue Learning →"}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* AI RECOMMENDATIONS PAGE */}
        {activePage === "AI" && (
          <section className="page-section">
            <div className="section-intro">
              <span className="eyebrow">
                SMART LEARNING
              </span>

              <h2>AI Recommendations</h2>

              <p>
                Recommendations based on your current
                performance.
              </p>

              {recommendationError && (
                <p role="alert" className="loading-message">
                  {recommendationError} The page will still
                  show any available dashboard data.
                </p>
              )}

              {recommendationData && (
                <p className="loading-message">
                  Learning score:{" "}
                  {recommendationData.learning_score}/100 ·
                  Completed lessons:{" "}
                  {recommendationData.completed_lessons ?? 0}/
                  {recommendationData.tracked_lessons ?? 0}
                </p>
              )}
            </div>

            <section className="ai-card">
              <div className="ai-icon">🤖</div>

              <div className="ai-content">
                <span>YOUR RECOMMENDED LEVEL</span>
                <h2>{recommendedLevel}</h2>

                <p>
                  Your current average score is{" "}
                  <strong>
                    {performance.average_score}%
                  </strong>
                  . Continue completing lessons to improve
                  your learning progress.
                </p>
              </div>

              <div className="ai-level">
                {recommendedLevel}
              </div>
            </section>

            <section className="courses-section">
              <div className="section-heading">
                <div>
                  <span>RECOMMENDED FOR YOU</span>
                  <h2>Learning Courses</h2>
                </div>
              </div>

              <div className="course-grid">
                {recommendedCourses.map((course) => {
                  const localCourse = coursesData.find(
                    (item) => item.id === course.id
                  );

                  return (
                    <div
                      className="course-card"
                      key={course.id}
                    >
                      <div className="course-image">
                        {localCourse?.icon || "📚"}
                      </div>

                      <div className="course-body">
                        <span className="course-level">
                          {course.level || recommendedLevel}
                        </span>

                        <h3>{course.title}</h3>

                        <p>
                          Recommended based on your learning
                          level.
                        </p>

                        <button
                          className="large-course-button"
                          disabled={!localCourse}
                          onClick={() =>
                            openCourse(localCourse)
                          }
                        >
                          View Course →
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {recommendedCourses.length === 0 && (
                <p className="loading-message">
                  No recommendations available yet.
                </p>
              )}
            </section>
          </section>
        )}
      </main>
    </div>
  );
}

export default App;