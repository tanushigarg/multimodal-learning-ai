//Login.js

import React, { useState } from "react";
import axios from "axios";
import "./Login.css";

export default function Login({ isAdmin, onLogin }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const login = async () => {
    try {
      const url = isAdmin
        ? "http://localhost:5005/admin-login"
        : "http://localhost:5005/user-login";

    const res = await axios.post(url, { username, password });

    if (res.data.success) {
      onLogin(username);
    } else {
      setError("Invalid username or password.");
    }
    } catch (err) {
      setError("An error occurred. Please try again.");
    }
  };

  return (
    <div className="login-container">
      <div className="login-card">
        <h2 className="login-title">
          {isAdmin ? "Admin Login" : "Welcome Back"}
        </h2>

        <input
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          placeholder="Username"
          className="login-input"
        />
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Password"
          className="login-input"
        />

        <button onClick={login} className="login-button">
          Log In
        </button>

        {error && <p className="login-error">{error}</p>}
      </div>
    </div>
  );
}
