// App.jsx
import { Route, Routes } from "react-router-dom";
import Navbar from "./components/Navbar";
import Optimizer from "./pages/Optimizer";
import Pricing from "./pages/Pricing";
import Footer from "./components/Footer";
import Settings from "./pages/Settings";
import ForgotPasswordPage from "./pages/ForgotPasswordPage";
import PaymentConfirmation from "./pages/PaymentConfirmation";
import RegisterSuccess from "./pages/RegisterSuccess";
import { useAlert } from "./components/contexts/AlertContext";
import { useEffect } from "react";
import ChangePasswordPage from "./pages/ChangePasswordPage";
import Terms from "./pages/Terms";
import LandingPage from "./pages/LandingPage.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import GlobalXpToast from "./components/GlobalXpToast.jsx";
import Privacy from "./pages/Privacy.jsx";
import RegisterPage from "./pages/RegisterPage.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import { useAuth } from "./components/contexts/AuthContext.jsx";

export default function App() {
  const { user } = useAuth(); // Example auth context
  const { showAlert } = useAlert(); // Example alert system
  // Hide navbar if the user is in the chat page
  const hideNavbar = location.pathname.startsWith("/app/dashboard")

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const activated = params.get("activated");
    if (activated === "1") {
      showAlert("Your account has been successfully activated!", "success");
    }
  }, [location.search, showAlert]);
  return (
    <>
      {!hideNavbar && <Navbar />}
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/demo" element={<Optimizer />} />
        <Route path="/pricing" element={<Pricing />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/register-success" element={<RegisterSuccess />} />
        <Route path="/change-password/:resetToken" element={<ChangePasswordPage />} />
        <Route path="/payment-success" element={<PaymentConfirmation />} />
        <Route path="/terms" element={<Terms />} />
        <Route path="/privacy" element={<Privacy />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route element={<ProtectedRoute user={user} />}>
          <Route path="/dashboard" element={<Dashboard />} />
        </Route>
      </Routes>
      <GlobalXpToast />
      <Footer />
    </>
  )
}


