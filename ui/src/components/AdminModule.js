// AdminModule.js
import React, { useState } from "react";
import './AdminModule.css';

import ContentPerformance from './ContentPerformance';
import UserManagement from './UserManagement';
import ContentManagement from './ContentManagement';

const AdminModule = () => {
  const [activeTab, setActiveTab] = useState("performance");
  const [collapsed, setCollapsed] = useState(false);

  return (
    // NEW WRAPPER DIV
    <div className="admin-module-wrapper">
      <div className={`admin-container`}> 
        <div className={`admin-sidebar ${collapsed ? 'collapsed' : ''}`}>
          <button className="toggle-btn" onClick={() => setCollapsed(!collapsed)}>☰</button>
          {!collapsed && (
            <>
              <button
                onClick={() => setActiveTab("performance")}
                className={`sidebar-btn ${activeTab === "performance" ? "active" : ""}`}
              >
                Content Performance
              </button>
              <button
                onClick={() => setActiveTab("management")}
                className={`sidebar-btn ${activeTab === "management" ? "active" : ""}`}
              >
                User Management
              </button>
              <button
                onClick={() => setActiveTab("content")}
                className={`sidebar-btn ${activeTab === "content" ? "active" : ""}`}
              >
                View/Upload Content
              </button>
            </>
          )}
          {collapsed && (
              <>
                  <button
                    onClick={() => setActiveTab("performance")}
                    className={`sidebar-btn icon-btn ${activeTab === "performance" ? "active" : ""}`}
                    title="Content Performance"
                  > 📊 </button>
                  <button
                    onClick={() => setActiveTab("management")}
                    className={`sidebar-btn icon-btn ${activeTab === "management" ? "active" : ""}`}
                    title="User Management"
                  > 👥 </button>
                  <button
                    onClick={() => setActiveTab("content")}
                    className={`sidebar-btn icon-btn ${activeTab === "content" ? "active" : ""}`}
                    title="View/Upload Content"
                  > 📤 </button>
              </>
          )}
        </div>
        <div className="main-content"> 
          {activeTab === "performance" && <ContentPerformance />}
          {activeTab === "management" && <UserManagement />}
          {activeTab === "content" && <ContentManagement />}
        </div>
      </div>
    </div>
  );
};

export default AdminModule;