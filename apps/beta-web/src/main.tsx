import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import { AuthProvider } from "./context/AuthContext";
import { WorkspaceErrorBoundary } from "./components/WorkspaceErrorBoundary";
import { initializeTheme } from "./store/themeStore";
import "./index.css";
import "./styles/playground.css";
import "./styles/dashboard.css";

// Initialize theme before first render (handles localStorage + system pref)
initializeTheme();

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <WorkspaceErrorBoundary><BrowserRouter>
      <AuthProvider>
        <App />
      </AuthProvider>
    </BrowserRouter></WorkspaceErrorBoundary>
  </React.StrictMode>
);
