import { StrictMode, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.jsx";
import { BrowserRouter } from "react-router-dom";
import { AuthProvider, useAuth } from "./components/contexts/AuthContext.jsx";
import { AlertProvider, useAlert } from "./components/contexts/AlertContext";
import { GamificationProvider, BADGES } from "./components/contexts/GamificationContext";

// Bridge so we can use the hook correctly
function GamificationWithAlerts({ children }) {
  const { showAlert } = useAlert();
  const { user } = useAuth();

  // Buffer badges that arrive close together
  const bufferRef = useRef(new Set());
  const timerRef = useRef(null);

  const flush = () => {
    const ids = Array.from(bufferRef.current);
    bufferRef.current.clear();
    if (ids.length === 0) return;

    const names = ids.map((id) => BADGES[id]?.name || id).join(", ");
    showAlert(`🏅 New badges unlocked: ${names}`, "success");
  };

  const onBadge = (badgeId) => {
    bufferRef.current.add(badgeId);           // de-dupe within the window
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(flush, 1200); // adjust window as you like
  };

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  return (
    <GamificationProvider
      key={user?.userId || 'guest'}
      onBadge={onBadge}
      userId={user?.userId}
    >
      {children}
    </GamificationProvider>
  );;
}

function AppProviders({ children }) {
  return (
    <AuthProvider>
      <AlertProvider>
        <GamificationWithAlerts>
          <BrowserRouter basename="/app">{children}</BrowserRouter>
        </GamificationWithAlerts>
      </AlertProvider>
    </AuthProvider>
  );
}

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <AppProviders>
      <App />
    </AppProviders>
  </StrictMode>
);
