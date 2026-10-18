import { useState } from "react";
import "./Login.css";

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();

    setMessage("");
    setLoading(true);

    try {
      const response = await fetch(
        "https://identified-aids-moderator-adjustable.trycloudflare.com/api/api/login",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            email: email,
            password: password,
          }),
        }
      );

      const data = await response.json();

      console.log("Login response:", data);

      if (data.success) {
        localStorage.setItem(
          "user",
          JSON.stringify(data.user)
        );

        setMessage("Login successful!");

        window.location.replace("/dashboard");
      } else {
        setMessage(data.message);
      }
    } catch (error) {
      console.error("Login error:", error);

      setMessage(
        "Cannot connect to backend. Make sure Flask is running."
      );
    }

    setLoading(false);
  };

  return (
    <div className="login-page">

      {/* =====================================================
          DECORATIVE BACKGROUND
      ===================================================== */}

      <div className="background-shape shape-one"></div>
      <div className="background-shape shape-two"></div>
      <div className="background-shape shape-three"></div>

      {/* =====================================================
          MAIN CONTAINER
      ===================================================== */}

      <div className="login-container">

        {/* ===================================================
            LEFT HERO SECTION
        =================================================== */}

        <section className="login-hero">

          {/* BRAND */}

          <div className="hero-brand">

            <div className="hero-logo">
              AI
            </div>

            <div>
              <h2>
                AICTE Meeting
              </h2>

              <p>
                Smarter Meetings
                <span>•</span>
                Better Decisions
                <span>•</span>
                Brighter Future
              </p>
            </div>

          </div>

          {/* HERO TEXT */}

          <div className="hero-content">

            <p className="hero-small-title">
              AI-POWERED COLLABORATION
            </p>

            <h1>
              AI-Powered
              <br />
              <span>
                Meeting Solutions
              </span>
            </h1>

            <p className="hero-description">
              Connect, collaborate and create
              better outcomes with AICTE Meeting.
            </p>

          </div>

          {/* =================================================
              AI MEETING ILLUSTRATION
          ================================================= */}

          <div className="hero-illustration">

            {/* FLOATING AI ICON */}

            <div className="ai-floating-node ai-node-main">
              AI
            </div>

            {/* TOP DOCUMENT NODE */}

            <div className="illustration-node node-top">
              <div className="node-icon">
                ▤
              </div>
            </div>

            {/* LEFT DOCUMENT NODE */}

            <div className="illustration-node node-left">
              <div className="node-icon">
                ▤
              </div>
            </div>

            {/* RIGHT PEOPLE NODE */}

            <div className="illustration-node node-right">
              <div className="node-icon">
                👥
              </div>
            </div>

            {/* BOTTOM RIGHT ANALYTICS NODE */}

            <div className="illustration-node node-bottom">
              <div className="node-icon">
                ↗
              </div>
            </div>

            {/* CONNECTING LINES */}

            <div className="connection-line line-top"></div>
            <div className="connection-line line-left"></div>
            <div className="connection-line line-right"></div>
            <div className="connection-line line-bottom"></div>

            {/* LAPTOP */}

            <div className="laptop">

              <div className="laptop-screen">

                <div className="screen-top-bar">

                  <div className="screen-dot"></div>
                  <div className="screen-dot"></div>
                  <div className="screen-dot"></div>

                  <span>
                    AICTE Meeting
                  </span>

                </div>

                <div className="meeting-grid">

                  <div className="person-card">
                    <div className="person-avatar person-blue">
                      👨🏻
                    </div>
                  </div>

                  <div className="person-card">
                    <div className="person-avatar person-purple">
                      👩🏻
                    </div>
                  </div>

                  <div className="person-card">
                    <div className="person-avatar person-pink">
                      👩🏻
                    </div>
                  </div>

                  <div className="person-card">
                    <div className="person-avatar person-green">
                      👨🏻
                    </div>
                  </div>

                </div>

                <div className="screen-controls">

                  <span>🎤</span>
                  <span>📹</span>
                  <span>💬</span>
                  <span>👥</span>

                </div>

              </div>

              <div className="laptop-base"></div>

            </div>

            {/* DESK */}

            <div className="desk-line"></div>

            {/* PLANT */}

            <div className="plant">

              <div className="plant-leaf leaf-one"></div>
              <div className="plant-leaf leaf-two"></div>
              <div className="plant-leaf leaf-three"></div>
              <div className="plant-stem"></div>

              <div className="plant-pot"></div>

            </div>

            {/* NOTEBOOK */}

            <div className="notebook">

              <div className="notebook-page"></div>

              <div className="pen"></div>

            </div>

          </div>

          {/* HERO BOTTOM */}

          <div className="hero-footer">

            <div className="footer-dot"></div>

            <span>
              Personalized online meetings powered by AI
            </span>

          </div>

        </section>

        {/* ===================================================
            RIGHT LOGIN SECTION
        =================================================== */}

        <section className="login-section">

          <div className="login-card">

            {/* LOGO */}

            <div className="logo-circle">
              AI
            </div>

            {/* TITLE */}

            <h1>
              Welcome Back
            </h1>

            <p className="subtitle">
              Sign in to AICTE Meeting
            </p>

            {/* FORM */}

            <form onSubmit={handleSubmit}>

              {/* EMAIL */}

              <div className="input-group">

                <label>
                  Email Address
                </label>

                <div className="input-wrapper">

                  <span className="input-icon">
                    ✉
                  </span>

                  <input
                    type="email"
                    placeholder="Enter your email"
                    value={email}
                    onChange={(e) =>
                      setEmail(e.target.value)
                    }
                    required
                  />

                </div>

              </div>

              {/* PASSWORD */}

              <div className="input-group">

                <label>
                  Password
                </label>

                <div className="input-wrapper">

                  <span className="input-icon">
                    🔒
                  </span>

                  <input
                    type="password"
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) =>
                      setPassword(e.target.value)
                    }
                    required
                  />

                </div>

              </div>

              {/* LOGIN BUTTON */}

              <button
                className="login-button"
                type="submit"
                disabled={loading}
              >
                {loading
                  ? "Signing In..."
                  : "Sign In"}
              </button>

            </form>

            {/* MESSAGE */}

            {message && (
              <p
                className={
                  message.toLowerCase().includes("successful")
                    ? "message success-message"
                    : "message error-message"
                }
              >
                {message}
              </p>
            )}

            {/* REGISTER */}

            <p className="register-text">

              Don't have an account?

              <span
                onClick={() => {
                  window.location.href =
                    "/register";
                }}
              >
                Register
              </span>

            </p>

            {/* BOTTOM INFO */}

            <div className="login-security">

              <span>
                🔐
              </span>

              Secure AICTE Meeting Access

            </div>

          </div>

        </section>

      </div>

    </div>
  );
}

export default Login;