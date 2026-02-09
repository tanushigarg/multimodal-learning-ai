import React, { useState } from "react";
import axios from "axios";
import "./Signup.css";

export default function Signup({
  isAdmin = false,
  onSignupComplete,
  switchToUserLogin,
  switchToAdminSignup,
  switchToAdminLogin,
  switchToUserSignup,
}) {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("");

  const handleSignup = async () => {
    if (!fullName.trim()) {
      setMessage("Please fill value for Full Name");
      return;
    }
    if (!email.trim()) {
      setMessage("Please fill value for Email Address");
      return;
    }
    if (!username.trim()) {
      setMessage("Please fill value for Username");
      return;
    }
    if (!password) {
      setMessage("Please fill value for Password");
      return;
    }
    if (!confirmPassword) {
      setMessage("Please fill value for Confirm Password");
      return;
    }
    if (password !== confirmPassword) {
      setMessage("Passwords do not match.");
      return;
    }

    try {
      const endpoint = isAdmin
        ? `http://localhost:5005/admin-signup`
        : `http://localhost:5005/user-signup`;

      const res = await axios.post(endpoint, {
        full_name: fullName,
        email,
        username,
        password,
      });

      if (res.data.success) {
        onSignupComplete(username);
      } else {
        setMessage(res.data.message || "Signup failed.");
      }
    } catch (err) {
      setMessage("An error occurred during signup.");
    }
  };

  return (
    <div className="signup-container">
      <div className="video-transcript-toggle">
        <button
          className={`tab-btn ${!isAdmin ? "active" : ""}`}
          onClick={switchToUserSignup}
        >
          User Mode
        </button>
        <button
          className={`tab-btn ${isAdmin ? "active" : ""}`}
          onClick={switchToAdminSignup}
        >
          Admin Mode
        </button>
      </div>
      <div className="signup-card">
        <h2 className="signup-title">
          {isAdmin ? "Create Admin Account" : "Create User Account"}
        </h2>

        <input
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          placeholder="Full Name"
          className="signup-input"
        />
        <input
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Email Address"
          className="signup-input"
        />
        <input
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          placeholder="Username"
          className="signup-input"
        />
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Create Password"
          className="signup-input"
        />
        <input
          type="password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          placeholder="Confirm Password"
          className="signup-input"
        />

        <button onClick={handleSignup} className="signup-button">
          {isAdmin ? "Admin Sign Up" : "User Sign Up"}
        </button>

        {message && <p className="signup-error">{message}</p>}

        <p className="signup-footer">
          Already signed up?{" "}
          <button
            onClick={isAdmin ? switchToAdminLogin : switchToUserLogin}
            className="signup-link"
          >
            {isAdmin ? "Log in here as Admin" : "Log in here as User"}
          </button>
        </p>
      </div>
    </div>
  );
}
