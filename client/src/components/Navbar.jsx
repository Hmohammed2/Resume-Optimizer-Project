import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Menu, X } from "lucide-react";
import { useAuth } from "../components/contexts/AuthContext";
import LoginModal from "./LoginModal";
import RegisterModal from "./RegisterModal";
import { useAlert } from "./contexts/AlertContext";

export default function Navbar() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { showAlert } = useAlert()
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [isLoginOpen, setIsLoginOpen] = useState(false);
  const [isRegisterOpen, setIsRegisterOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 30);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const handleLogout = () => {
    logout();
    navigate("/");
    showAlert("You have successfully logged out!", "success")
  };

  return (
    <>
      <LoginModal isOpen={isLoginOpen} onClose={() => setIsLoginOpen(false)} />
      <RegisterModal
        isOpen={isRegisterOpen}
        onClose={() => setIsRegisterOpen(false)}
      />
      <nav
        className={`fixed top-0 w-full z-40 transition-all duration-300 ${scrolled
          ? "bg-white/80 backdrop-blur shadow"
          : "bg-gradient-to-r from-indigo-700 to-cyan-400 text-white"
          }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            {/* Logo */}
            <button onClick={() => navigate("/")}>
              <img
                src="logo.webp"
                alt="Logo"
                className={`w-44 h-auto cursor-pointer ${scrolled ? "brightness-100" : "brightness-200"
                  }`}
              />
            </button>

            {/* Desktop Menu */}
            <div
              className={`hidden md:flex items-center gap-6 text-sm md:text-base ${scrolled ? "text-gray-700" : "text-white"
                }`}
            >
              {user ? (
                <>
                  <Link to="/" className="hover:underline">
                    Home
                  </Link>
                  <Link to="/profile" className="hover:underline">
                    Profile
                  </Link>
                  <button
                    onClick={handleLogout}
                    className="hover:underline focus:outline-none"
                  >
                    Logout
                  </button>
                </>
              ) : (
                <>
                  <Link to="/pricing" className="hover:underline">
                    Pricing
                  </Link>
                  <button
                    onClick={() => setIsRegisterOpen(true)}
                    className="hover:underline focus:outline-none"
                  >
                    Register
                  </button>
                  <button
                    onClick={() => setIsLoginOpen(true)}
                    className="hover:underline focus:outline-none"
                  >
                    Login
                  </button>
                </>
              )}
            </div>

            {/* Mobile Hamburger */}
            <div className="md:hidden flex items-center">
              <button
                onClick={() => setMenuOpen(!menuOpen)}
                className={`${scrolled ? "text-gray-700" : "text-white"}`}
              >
                {menuOpen ? <X size={24} /> : <Menu size={24} />}
              </button>
            </div>
          </div>

          {/* Mobile Menu */}
          {menuOpen && (
            <div className="md:hidden mt-2 space-y-2 pb-4 px-6">
              {user ? (
                <>
                  <Link to="/" className="block hover:underline">
                    Home
                  </Link>
                  <Link to="/profile" className="block hover:underline">
                    Profile
                  </Link>
                  <button
                    onClick={() => {
                      handleLogout();
                      setMenuOpen(false);
                    }}
                    className="block hover:underline w-full text-left"
                  >
                    Logout
                  </button>
                </>
              ) : (
                <>
                  <Link to="/pricing" className="block hover:underline">
                    Pricing
                  </Link>
                  <button
                    onClick={() => {
                      setIsRegisterOpen(true);
                      setMenuOpen(false);
                    }}
                    className="block hover:underline w-full text-left"
                  >
                    Register
                  </button>
                  <button
                    onClick={() => {
                      setIsLoginOpen(true);
                      setMenuOpen(false);
                    }}
                    className="block hover:underline w-full text-left"
                  >
                    Login
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      </nav>
    </>
  );
}
