import { useState } from "react";
import "./Register.css";

function Register() {

  const [name, setName] = useState("");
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
      "https://identified-aids-moderator-adjustable.trycloudflare.com/api/register",
        {
          method: "POST",

          headers: {
            "Content-Type": "application/json",
          },

          body: JSON.stringify({
            name: name,
            email: email,
            password: password,
          }),
        }
      );


      const data = await response.json();


      if (data.success) {

        setMessage(
          "Registration successful! Redirecting to login..."
        );


        setTimeout(() => {

          window.location.href = "/";

        }, 1000);


      } else {

        setMessage(data.message);

      }


    } catch (error) {

      console.error(error);

      setMessage(
        "Cannot connect to backend. Make sure Flask is running."
      );

    }


    setLoading(false);

  };


  return (

    <div className="register-page">

      <div className="register-card">


        {/* Logo */}

        <div className="logo-circle">
          AI
        </div>


        <h1>
          Create Account
        </h1>


        <p className="subtitle">
          Register for AICTE Meeting System
        </p>


        <form onSubmit={handleSubmit}>


          {/* Name */}

          <div className="input-group">

            <label>
              Full Name
            </label>

            <input
              type="text"
              placeholder="Enter your name"
              value={name}
              onChange={(e) =>
                setName(e.target.value)
              }
              required
            />

          </div>


          {/* Email */}

          <div className="input-group">

            <label>
              Email Address
            </label>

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


          {/* Password */}

          <div className="input-group">

            <label>
              Password
            </label>

            <input
              type="password"
              placeholder="Create a password"
              value={password}
              onChange={(e) =>
                setPassword(e.target.value)
              }
              required
            />

          </div>


          {/* Register Button */}

          <button
            className="register-button"
            type="submit"
            disabled={loading}
          >

            {loading
              ? "Creating Account..."
              : "Create Account"}

          </button>

        </form>


        {/* Message */}

        {message && (

          <p className="message">
            {message}
          </p>

        )}


        {/* Login */}

        <p className="login-text">

          Already have an account?

          <span
            onClick={() => {
              window.location.href = "/";
            }}
          >
            Sign In
          </span>

        </p>


      </div>

    </div>

  );
}

export default Register;