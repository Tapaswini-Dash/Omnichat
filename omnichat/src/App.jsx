import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { SocketProvider } from "./context/SocketContext";
// Pages
import LandingPage from "./pages/LandingPage";
import AuthPage from "./pages/AuthPage";

// General Chat
import GeneralChatLayout from "./pages/GeneralChat/GeneralChatLayout";

// Business Console
import BusinessLayout from "./pages/BusinessConsole/BusinessLayout";
import BusinessDashboard from "./pages/BusinessConsole/BusinessDashboard";
import InboxPage from "./pages/BusinessConsole/InboxPage";
import ChannelsPage from "./pages/BusinessConsole/ChannelsPage";
import BroadcastPage from "./pages/BusinessConsole/BroadcastPage";
import AnalyticsPage from "./pages/BusinessConsole/AnalyticsPage";
import TeamPage from "./pages/BusinessConsole/TeamPage";
import BusinessProfile from "./pages/BusinessConsole/BusinessProfile";

// Admin
import AdminLayout from "./pages/Admin/AdminLayout";
import AdminDashboard from "./pages/Admin/AdminDashboard";
import UsersPage from "./pages/Admin/UsersPage";
import BusinessesPage from "./pages/Admin/BusinessesPage";


// ── Protected Route ───────────────────────────────────────────────────────────
const ProtectedRoute = ({ children, allowedRoles }) => {
  const { isAuthenticated, user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div style={{
        height: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#09080a",
        color: "rgba(255,255,255,0.4)",
        fontFamily: "Instrument Sans, sans-serif",
        fontSize: 14,
        gap: 10,
      }}>
        <span style={{ animation: "spin 1s linear infinite", display: "inline-block" }}>⏳</span>
        Loading...
        <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/auth" state={{ from: location }} replace />;
  }

  // Role mismatch → redirect to correct portal
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    if (user.role === "admin") return <Navigate to="/admin" replace />;
    if (user.role === "business") return <Navigate to="/business" replace />;
    return <Navigate to="/chat" replace />;
  }

  return children;
};

// ── Public Route (redirect away if already logged in) ─────────────────────────
const PublicRoute = ({ children }) => {
  const { isAuthenticated, user, loading } = useAuth();

  if (loading) return null;

  if (isAuthenticated && user) {
    if (user.role === "admin") return <Navigate to="/admin" replace />;
    if (user.role === "business") return <Navigate to="/business" replace />;
    return <Navigate to="/chat" replace />;
  }

  return children;
};


// ── App ───────────────────────────────────────────────────────────────────────
const App = () => {
  return (
    <AuthProvider>
      <SocketProvider>
        <BrowserRouter>
          <Routes>

            {/* Public */}
            <Route path="/" element={<LandingPage />} />
            <Route
              path="/auth"
              element={
                <PublicRoute>
                  <AuthPage />
                </PublicRoute>
              }
            />

            {/* General Chat (personal users) */}
            <Route
              path="/chat"
              element={
                <ProtectedRoute allowedRoles={["user"]}>
                  <GeneralChatLayout />
                </ProtectedRoute>
              }
            />

            {/* Business Console */}
            <Route
              path="/business"
              element={
                <ProtectedRoute allowedRoles={["business"]}>
                  <BusinessLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<BusinessDashboard />} />
              <Route path="inbox" element={<InboxPage />} />
              <Route path="channels" element={<ChannelsPage />} />
              <Route path="broadcast" element={<BroadcastPage />} />
              <Route path="analytics" element={<AnalyticsPage />} />
              <Route path="team" element={<TeamPage />} />
              <Route path="profile" element={<BusinessProfile />} />
            </Route>

            {/* Admin Panel */}
            <Route
              path="/admin"
              element={
                <ProtectedRoute allowedRoles={["admin"]}>
                  <AdminLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<AdminDashboard />} />
              <Route path="users" element={<UsersPage />} />
              <Route path="businesses" element={<BusinessesPage />} />
            </Route>

            {/* Catch-all */}
            <Route path="*" element={<Navigate to="/" replace />} />

          </Routes>
        </BrowserRouter>
      </SocketProvider>
    </AuthProvider>
  );
};

export default App;
