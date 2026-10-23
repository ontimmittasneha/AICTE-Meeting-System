import {
  useCallback,
  useEffect,
  useState
} from "react";

import {
  useNavigate
} from "react-router-dom";

import "./Dashboard.css";

const API =
  "https://aicte-meeting-system.onrender.com";

function Dashboard() {

  const navigate =
    useNavigate();

  const [user, setUser] =
    useState(null);

  const [loading, setLoading] =
    useState(true);

  const [message, setMessage] =
    useState("");

  const [meetings, setMeetings] =
    useState([]);

  const [stats, setStats] =
    useState({
      totalMeetings: 0,
      participants: 0,
      upcoming: 0,
      completed: 0
    });


  // =====================================================
  // LOAD DASHBOARD
  // =====================================================

  const loadDashboard =
    useCallback(async () => {

      try {

        const storedUser =
          localStorage.getItem("user");

        if (!storedUser) {
          navigate("/");
          return;
        }

        const parsedUser =
          JSON.parse(storedUser);

        setUser(parsedUser);


        const response =
          await fetch(
            `${API}/api/meetings/${parsedUser.id}`
          );


        const data =
          await response.json();


        if (!response.ok || !data.success) {

          throw new Error(
            data.message ||
            "Unable to load meetings"
          );

        }


        const meetingList =
          Array.isArray(data.meetings)
            ? data.meetings
            : [];


        setMeetings(
          meetingList
        );


        // -------------------------------------------------
        // CALCULATE STATS
        // -------------------------------------------------

        const now =
          new Date();


        let upcomingCount = 0;

        let completedCount = 0;

        let participantCount = 0;


        meetingList.forEach(
          meeting => {

            if (
              meeting.meeting_date &&
              meeting.meeting_time
            ) {

              const meetingDate =
                new Date(
                  `${meeting.meeting_date}T${meeting.meeting_time}`
                );


              if (
                meetingDate >= now
              ) {

                upcomingCount++;

              } else {

                completedCount++;

              }

            }


            participantCount +=
              Number(
                meeting.participant_count ||
                0
              );

          }
        );


        setStats({

          totalMeetings:
            meetingList.length,

          participants:
            participantCount,

          upcoming:
            upcomingCount,

          completed:
            completedCount

        });


      } catch (error) {

        console.error(
          "Dashboard error:",
          error
        );

        setMessage(
          error.message
        );

      } finally {

        setLoading(false);

      }

    }, [navigate]);


  // =====================================================
  // LOAD PAGE
  // =====================================================

  useEffect(() => {

    loadDashboard();

  }, [loadDashboard]);


  // =====================================================
  // LOGOUT
  // =====================================================

  const handleLogout =
    () => {

      localStorage.removeItem(
        "user"
      );

      localStorage.removeItem(
        "currentMeeting"
      );

      navigate("/");

    };


  // =====================================================
  // OPEN MEETING
  // =====================================================

  const handleOpenMeeting =
    meeting => {

      if (
        !meeting ||
        !meeting.meeting_id
      ) {

        setMessage(
          "Meeting ID is missing."
        );

        return;

      }


      localStorage.setItem(
        "currentMeeting",
        JSON.stringify(
          meeting
        )
      );


      navigate(
        `/meeting?meetingId=${encodeURIComponent(
          meeting.meeting_id
        )}`
      );

    };


  // =====================================================
  // SCROLL TO MY MEETINGS
  // =====================================================

  const scrollToMeetings =
    () => {

      document
        .getElementById(
          "my-meetings"
        )
        ?.scrollIntoView({
          behavior: "smooth"
        });

    };


  // =====================================================
  // GET UPCOMING
  // =====================================================

  const getUpcomingMeetings =
    () => {

      const now =
        new Date();


      return meetings
        .filter(
          meeting => {

            if (
              !meeting.meeting_date ||
              !meeting.meeting_time
            ) {

              return false;

            }


            const meetingDate =
              new Date(
                `${meeting.meeting_date}T${meeting.meeting_time}`
              );


            return (
              meetingDate >= now
            );

          }
        )
        .sort(
          (a, b) => {

            const dateA =
              new Date(
                `${a.meeting_date}T${a.meeting_time}`
              );

            const dateB =
              new Date(
                `${b.meeting_date}T${b.meeting_time}`
              );

            return (
              dateA - dateB
            );

          }
        );

    };


  // =====================================================
  // FORMAT DATE
  // =====================================================

  const formatDate =
    dateValue => {

      if (!dateValue) {
        return "-";
      }

      try {

        return new Date(
          `${dateValue}T00:00:00`
        ).toLocaleDateString(
          "en-IN",
          {
            day: "2-digit",
            month: "short",
            year: "numeric"
          }
        );

      } catch {

        return dateValue;

      }

    };


  // =====================================================
  // LOADING
  // =====================================================

  if (loading) {

    return (

      <div className="dashboard-loading">

        <div className="loading-spinner">
          ⏳
        </div>

        <p>
          Loading dashboard...
        </p>

      </div>

    );

  }


  const upcomingMeetings =
    getUpcomingMeetings();


  return (

    <div className="dashboard-container">


      {/* =================================================
          SIDEBAR
      ================================================= */}

      <aside className="sidebar">


        {/* LOGO */}

        <div className="sidebar-logo">

          <div className="logo-box">
            AI
          </div>

          <div className="logo-text">

            <h2>
              AICTE
            </h2>

            <p>
              Meeting System
            </p>

          </div>

        </div>


        {/* MENU */}

        <div className="sidebar-menu">


          {/* DASHBOARD */}

          <div
            className="sidebar-item active"
            onClick={() =>
              navigate("/dashboard")
            }
          >

            <span className="sidebar-icon">
              🏠
            </span>

            <span>
              Dashboard
            </span>

          </div>


          {/* MY MEETINGS */}

          <div
            className="sidebar-item"
            onClick={
              scrollToMeetings
            }
          >

            <span className="sidebar-icon">
              🗓️
            </span>

            <span>
              My Meetings
            </span>

          </div>


          {/* CREATE MEETING */}

          <div
            className="sidebar-item"
            onClick={() =>
              navigate(
                "/create-meeting"
              )
            }
          >

            <span className="sidebar-icon">
              ➕
            </span>

            <span>
              Create Meeting
            </span>

          </div>


          {/* JOIN MEETING */}

          <div
            className="sidebar-item"
            onClick={() =>
              navigate(
                "/join-meeting"
              )
            }
          >

            <span className="sidebar-icon">
              🔗
            </span>

            <span>
              Join Meeting
            </span>

          </div>


          {/* PROFILE */}

          <div
            className="sidebar-item"
            onClick={() =>
              setMessage(
                "Profile feature will be added in the next step."
              )
            }
          >

            <span className="sidebar-icon">
              👤
            </span>

            <span>
              Profile
            </span>

          </div>


          {/* SETTINGS */}

          <div
            className="sidebar-item"
            onClick={() =>
              setMessage(
                "Settings feature will be added in the next step."
              )
            }
          >

            <span className="sidebar-icon">
              ⚙️
            </span>

            <span>
              Settings
            </span>

          </div>

        </div>


        {/* LOGOUT */}

        <div
          className="logout-item"
          onClick={
            handleLogout
          }
        >

          <span>
            🚪
          </span>

          <span>
            Logout
          </span>

        </div>

      </aside>


      {/* =================================================
          MAIN
      ================================================= */}

      <main className="dashboard-main">


        {/* =================================================
            HEADER
        ================================================= */}

        <header className="dashboard-header">


          <div className="header-title">

            <h1>
              Dashboard
            </h1>

            <p>
              Manage your AICTE meetings
            </p>

          </div>


          <div className="header-right">


            {/* NOTIFICATION */}

            <button
              className="notification-button"
              onClick={() =>
                setMessage(
                  "Notification system will be connected after the dashboard is working."
                )
              }
              title="Notifications"
            >

              🔔

            </button>


            {/* USER */}

            <div className="user-info">

              <div className="user-avatar">

                {(
                  user?.name ||
                  "U"
                )
                  .charAt(0)
                  .toUpperCase()}

              </div>


              <div className="user-details">

                <h3>
                  {user?.name ||
                    "User"}
                </h3>

                <p>
                  {user?.email ||
                    "Meeting Host"}
                </p>

              </div>

            </div>

          </div>

        </header>


        {/* =================================================
            MESSAGE
        ================================================= */}

        {message && (

          <div className="dashboard-message">

            <span>
              {message}
            </span>

            <button
              onClick={() =>
                setMessage("")
              }
            >
              ✕
            </button>

          </div>

        )}


        {/* =================================================
            WELCOME
        ================================================= */}

        <section className="welcome-card">


          <div className="welcome-content">

            <p className="welcome-small">
              Welcome back 👋
            </p>

            <h2>
              Hello,{" "}
              {user?.name ||
                "User"}
              !
            </h2>

            <p className="welcome-description">
              Start or join an online meeting with your team.
            </p>

          </div>


          <button
            className="create-meeting-top-button"
            onClick={() =>
              navigate(
                "/create-meeting"
              )
            }
          >

            + Create Meeting

          </button>

        </section>


        {/* =================================================
            QUICK ACTIONS
        ================================================= */}

        <section className="quick-actions-section">

          <div className="section-title-row">

            <div>

              <h2>
                Quick Actions
              </h2>

              <p>
                Quickly access your meeting tools
              </p>

            </div>

          </div>


          <div className="quick-actions">


            {/* CREATE */}

            <div
              className="quick-action-card"
              onClick={() =>
                navigate(
                  "/create-meeting"
                )
              }
            >

              <div className="quick-action-icon">
                🗓️
              </div>

              <h3>
                Create Meeting
              </h3>

              <p>
                Schedule a new meeting
              </p>

            </div>


            {/* JOIN */}

            <div
              className="quick-action-card"
              onClick={() =>
                navigate(
                  "/join-meeting"
                )
              }
            >

              <div className="quick-action-icon">
                🔗
              </div>

              <h3>
                Join Meeting
              </h3>

              <p>
                Join using Meeting ID
              </p>

            </div>


            {/* MY MEETINGS */}

            <div
              className="quick-action-card"
              onClick={
                scrollToMeetings
              }
            >

              <div className="quick-action-icon">
                📋
              </div>

              <h3>
                My Meetings
              </h3>

              <p>
                View your meetings
              </p>

            </div>

          </div>

        </section>


        {/* =================================================
            OVERVIEW
        ================================================= */}

        <section className="overview-section">


          <div className="section-title-row">

            <div>

              <h2>
                Overview
              </h2>

              <p>
                Your meeting activity
              </p>

            </div>

          </div>


          <div className="overview-cards">


            {/* TOTAL */}

            <div className="overview-card">

              <div className="overview-icon">
                🗓️
              </div>

              <div className="overview-info">

                <p>
                  Total Meetings
                </p>

                <h3>
                  {stats.totalMeetings}
                </h3>

              </div>

            </div>


            {/* PARTICIPANTS */}

            <div className="overview-card">

              <div className="overview-icon">
                👥
              </div>

              <div className="overview-info">

                <p>
                  Participants
                </p>

                <h3>
                  {stats.participants}
                </h3>

              </div>

            </div>


            {/* UPCOMING */}

            <div className="overview-card">

              <div className="overview-icon">
                ⏰
              </div>

              <div className="overview-info">

                <p>
                  Upcoming
                </p>

                <h3>
                  {stats.upcoming}
                </h3>

              </div>

            </div>


            {/* COMPLETED */}

            <div className="overview-card">

              <div className="overview-icon">
                ✅
              </div>

              <div className="overview-info">

                <p>
                  Completed
                </p>

                <h3>
                  {stats.completed}
                </h3>

              </div>

            </div>

          </div>

        </section>


        {/* =================================================
            UPCOMING MEETINGS
        ================================================= */}

        <section className="upcoming-section">


          <div className="section-title-row">

            <div>

              <h2>
                Upcoming Meetings
              </h2>

              <p>
                Your scheduled meetings
              </p>

            </div>


            <button
              className="view-all-button"
              onClick={
                scrollToMeetings
              }
            >
              View All
            </button>

          </div>


          {upcomingMeetings.length ===
          0 ? (

            <div className="empty-meetings">

              <div className="empty-icon">
                📅
              </div>

              <h3>
                No upcoming meetings
              </h3>

              <p>
                Create a meeting to get started.
              </p>

              <button
                className="empty-create-button"
                onClick={() =>
                  navigate(
                    "/create-meeting"
                  )
                }
              >
                Create Meeting
              </button>

            </div>

          ) : (

            <div className="meeting-list">

              {upcomingMeetings
                .slice(0, 5)
                .map(
                  meeting => (

                    <div
                      className="meeting-card"
                      key={
                        meeting.id
                      }
                    >

                      <div className="meeting-card-icon">
                        📅
                      </div>


                      <div className="meeting-card-content">

                        <h3>
                          {meeting.title}
                        </h3>

                        <div className="meeting-meta">

                          <span>
                            📅{" "}
                            {formatDate(
                              meeting.meeting_date
                            )}
                          </span>

                          <span>
                            ⏰{" "}
                            {meeting.meeting_time}
                          </span>

                        </div>

                        <p>
                          Meeting ID:{" "}
                          {meeting.meeting_id}
                        </p>

                      </div>


                      <button
                        className="open-meeting-button"
                        onClick={() =>
                          handleOpenMeeting(
                            meeting
                          )
                        }
                      >
                        Open Meeting
                      </button>

                    </div>

                  )
                )}

            </div>

          )}

        </section>


        {/* =================================================
            MY MEETINGS
        ================================================= */}

        <section
          className="my-meetings-section"
          id="my-meetings"
        >


          <div className="section-title-row">

            <div>

              <h2>
                My Meetings
              </h2>

              <p>
                Meetings created by you
              </p>

            </div>

          </div>


          {meetings.length ===
          0 ? (

            <div className="empty-meetings">

              <div className="empty-icon">
                📋
              </div>

              <h3>
                No meetings yet
              </h3>

              <p>
                Your created meetings will appear here.
              </p>

              <button
                className="empty-create-button"
                onClick={() =>
                  navigate(
                    "/create-meeting"
                  )
                }
              >
                Create Meeting
              </button>

            </div>

          ) : (

            <div className="meeting-list">

              {meetings
                .slice()
                .reverse()
                .map(
                  meeting => (

                    <div
                      className="meeting-card"
                      key={
                        meeting.id
                      }
                    >

                      <div className="meeting-card-icon">
                        📋
                      </div>


                      <div className="meeting-card-content">

                        <h3>
                          {meeting.title}
                        </h3>

                        <div className="meeting-meta">

                          <span>
                            📅{" "}
                            {formatDate(
                              meeting.meeting_date
                            )}
                          </span>

                          <span>
                            ⏰{" "}
                            {meeting.meeting_time}
                          </span>

                        </div>

                        <p>
                          Meeting ID:{" "}
                          {meeting.meeting_id}
                        </p>

                      </div>


                      <button
                        className="open-meeting-button"
                        onClick={() =>
                          handleOpenMeeting(
                            meeting
                          )
                        }
                      >
                        Open
                      </button>

                    </div>

                  )
                )}

            </div>

          )}

        </section>


      </main>

    </div>

  );

}

export default Dashboard;