import { useState, useEffect, useRef } from "react";
import { Link, useLocation } from "react-router-dom";
import { Menu, X } from "lucide-react";
import LoginModal from "./LoginModal";
import RegisterModal from "./RegisterModal";

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [isLoginOpen, setIsLoginOpen] = useState(false);
  const [isRegisterOpen, setIsRegisterOpen] = useState(false);
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);

  const location = useLocation();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 30);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Force "scrolled" styles on /demo
  const isDemoPage = location.pathname === "/demo";

  useEffect(() => {
    function onDocClick(e) {
      if (!menuRef.current) return;
      if (!menuRef.current.contains(e.target)) setOpen(false);
    }
    document.addEventListener("click", onDocClick);
    return () => document.removeEventListener("click", onDocClick);
  }, []);

  useEffect(() => {
    document.body.style.overflow = menuOpen ? "hidden" : "auto";
  }, [menuOpen]);

  return (
    <>
      <LoginModal isOpen={isLoginOpen} onClose={() => setIsLoginOpen(false)} />
      <RegisterModal
        isOpen={isRegisterOpen}
        onClose={() => setIsRegisterOpen(false)}
      />
      <nav
        className={`fixed top-0 w-full z-40 transition-all duration-300 ${(scrolled || isDemoPage) && !menuOpen
          ? "bg-white/80 backdrop-blur shadow text-gray-700"
          : "bg-transparent text-white"
          }`}
      >

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            {/* Logo */}
            <Link to="/">
              <img
                src="logo.webp"
                alt="Logo"
                className={`w-44 h-auto cursor-pointer ${scrolled ? "brightness-100" : "brightness-200"
                  }`}
              />
            </Link>

            {/* Desktop Menu */}
            <div
              className={`hidden md:flex items-center gap-6 text-sm md:text-base ${scrolled || isDemoPage ? "text-gray-700" : "text-white"
                }`}
            >
              <>
                <Link
                  to="/demo"
                  className="relative inline-block px-6 py-3 font-semibold text-white rounded-xl bg-gradient-to-r from-pink-500 via-yellow-400 to-blue-500 bg-[length:200%_200%] animate-gradient shadow-lg transition transform hover:scale-105 before:absolute before:inset-0 before:-z-10 before:rounded-xl before:blur-md before:bg-gradient-to-r before:from-pink-500 before:via-yellow-400 before:to-blue-500 before:bg-[length:200%_200%] before:animate-gradient"
                >
                  Free Demo
                </Link>

                <style>{`
        @keyframes gradient {
          0% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
          100% { background-position: 0% 50%; }
        }
        .animate-gradient {
          animation: gradient 4s ease infinite;
        }
      `}</style>
                <Link
                  to="/pricing"
                  className="hover:underline transition-colors duration-200"
                >
                  Pricing
                </Link>
                <button
                  onClick={() => setIsLoginOpen(true)}
                  className="hover:underline transition-colors duration-200"
                >
                  Login
                </button>
                <button
                  onClick={() => setIsRegisterOpen(true)}
                  className="text-sm px-3 py-2 rounded-md bg-indigo-600 text-white hover:bg-indigo-700 transition-colors duration-200"
                >
                  Sign Up
                </button>
              </>
            </div>

            {/* Mobile Hamburger */}
            <div className="md:hidden flex items-center">
              <button
                onClick={() => setMenuOpen(!menuOpen)}
                className={`${scrolled || isDemoPage ? "text-gray-700" : "text-white"}`}
              >
                {menuOpen ? <X size={24} /> : <Menu size={24} />}
              </button>
            </div>
          </div>
          {/* Mobile Menu Overlay */}
          {menuOpen && (
            <div
              className="fixed inset-0 z-50 bg-black flex justify-start text-black"
              onClick={() => setMenuOpen(false)}
            >
              <div
                className="w-3/4 max-w-xs bg-white h-full p-6 flex flex-col gap-6 shadow-xl animate-slide-in"
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  onClick={() => setMenuOpen(false)}
                  className="self-end text-gray-600 hover:text-gray-800"
                >
                  <X size={28} />
                </button>

                <nav className="flex flex-col gap-4 mt-4">
                  <Link
                    to="/demo"
                    onClick={() => setMenuOpen(false)}
                    className="relative inline-block px-6 py-3 font-semibold text-white rounded-xl bg-gradient-to-r from-pink-500 via-yellow-400 to-blue-500 bg-[length:200%_200%] animate-gradient shadow-lg transition transform hover:scale-105 before:absolute before:inset-0 before:-z-10 before:rounded-xl before:blur-md before:bg-gradient-to-r before:from-pink-500 before:via-yellow-400 before:to-blue-500 before:bg-[length:200%_200%] before:animate-gradient"
                  >
                    Free Demo
                  </Link>

                  <style>{`
        @keyframes gradient {
          0% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
          100% { background-position: 0% 50%; }
        }
        .animate-gradient {
          animation: gradient 4s ease infinite;
        }
      `}</style>
                  <Link
                    to="/pricing"
                    className="px-4 py-2 rounded-lg hover:bg-gray-100 transition"
                    onClick={() => setMenuOpen(false)}
                  >
                    Pricing
                  </Link>

                  <button
                    onClick={() => {
                      setIsRegisterOpen(true);
                      setMenuOpen(false);
                    }}
                    className="px-4 py-2 rounded-lg hover:bg-gray-100 transition text-left"
                  >
                    Register
                  </button>

                  <button
                    onClick={() => {
                      setIsLoginOpen(true);
                      setMenuOpen(false);
                    }}
                    className="px-4 py-2 rounded-lg hover:bg-gray-100 transition text-left"
                  >
                    Login
                  </button>
                </nav>
              </div>
            </div>
          )}



          {/* Animation */}
          <style>{`
@keyframes slideIn {
  0% { transform: translateX(100%); }
  100% { transform: translateX(0); }
}
.animate-slide-in {
  animation: slideIn 0.3s ease-out forwards;
}
`}</style>
        </div>
      </nav>
    </>
  );
}
