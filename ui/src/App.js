import React, { useState } from "react";
import Signup from "./components/Signup";
import Login from "./components/Login";
import Survey from "./components/Survey";
import AdminModule from "./components/AdminModule";
import UserModule from "./components/UserModule";
import "./App.css";

function App() {
  const [stage, setStage] = useState("userSignup");
  const [username, setUsername] = useState("");

  const handleSignupComplete = (user) => {
    setUsername(user);
    setStage("survey");
  };

  const handleLogin = (user) => {
    setUsername(user);
    setStage("userMain");
  };

  const handleSurveyComplete = (user) => {
    console.log(user);
    setStage("userMain");
  };

  const handleAdminSignupComplete = (adminUsername) => {
    setUsername(adminUsername);
    setStage("adminMain");
  };

  const handleAdminLoginComplete = (adminUsername) => {
    setUsername(adminUsername);
    setStage("adminMain");
  };

  return (
    <div className="app-container">
      <header className="top-bar">Fin-Wing AI-Enabled Learning</header>

      {stage === "userMain" && <UserModule username={username} />}
      {stage === "adminMain" && <AdminModule />}

      {stage === "userSignup" && (
        <Signup
          isAdmin={false}
          onSignupComplete={handleSignupComplete}
          switchToUserLogin={() => setStage("userLogin")}
          switchToAdminSignup={() => setStage("adminSignup")}
          switchToAdminLogin={() => setStage("adminLogin")}
          switchToUserSignup={() => setStage("userSignup")}
        />
      )}

      {stage === "userLogin" && (
        <Login
          isAdmin={false}
          onLogin={handleLogin}
        />
      )}

      {stage === "survey" && (
        <Survey username={username} onSurveyComplete={handleSurveyComplete} />
      )}

      {stage === "adminSignup" && (
        <Signup
          isAdmin={true}
          onSignupComplete={handleAdminSignupComplete}
          switchToUserLogin={() => setStage("userLogin")}
          switchToAdminSignup={() => setStage("adminSignup")}
          switchToAdminLogin={() => setStage("adminLogin")}
          switchToUserSignup={() => setStage("userSignup")}
        />
      )}

      {stage === "adminLogin" && (
        <Login
          isAdmin={true}
          onLogin={handleAdminLoginComplete}
        />
      )}
    </div>
  );
}

export default App;