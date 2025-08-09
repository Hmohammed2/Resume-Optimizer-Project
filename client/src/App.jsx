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

export default function App() {
  const { showAlert } = useAlert(); // Example alert system

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const activated = params.get("activated");
    if (activated === "1") {
      showAlert("Your account has been successfully activated!", "success");
    }
  }, [location.search, showAlert]);
  return (
    <>
      <Navbar />
      <Routes>
        <Route path="/" element={<Optimizer />} />
        <Route path="/pricing" element={<Pricing />} />
        <Route path="/profile" element={<Settings />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/register-success" element={<RegisterSuccess />} />
        <Route path="/change-password/:resetToken" element={<ChangePasswordPage />} />
        <Route path="/payment-success" element={<PaymentConfirmation />} />
        <Route path="/terms" element={<Terms/>} />
      </Routes>
      <Footer />
    </>
  )
}


