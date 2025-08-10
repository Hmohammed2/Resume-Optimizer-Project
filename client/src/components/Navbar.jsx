import { useState, useEffect, useRef } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Menu, X } from "lucide-react";
import { useAuth } from "../components/contexts/AuthContext";
import LoginModal from "./LoginModal";
import RegisterModal from "./RegisterModal";
import { useAlert } from "./contexts/AlertContext";
import { useGamification } from "./contexts/GamificationContext";
import { Avatar } from "../utils/Avatar";
import XpBarRPG from "./XpBarRPG";

function XpBar({ ratio }) {
  return (
    <div className="w-24 h-1.5 rounded-full bg-gray-200 overflow-hidden">
      <div
        className="h-full bg-gradient-to-r from-indigo-600 to-cyan-400"
        style={{ width: `${Math.max(0, Math.min(1, ratio)) * 100}%` }}
        aria-label="XP progress to next level"
      />
    </div>
  );
}

export default function Navbar() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { showAlert } = useAlert();
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [isLoginOpen, setIsLoginOpen] = useState(false);
  const [isRegisterOpen, setIsRegisterOpen] = useState(false);
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);
  const g = useGamification();

  // toast state for XP/level-up
  const [xpToast, setXpToast] = useState(null); // { delta, leveledUp, ts }
  const toastTimer = useRef(null);

  // track previous xp/level to detect changes
  const prevXp = useRef(g.state.xp);
  const prevLevel = useRef(g.currentLevel);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 30);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    function onDocClick(e) {
      if (!menuRef.current) return;
      if (!menuRef.current.contains(e.target)) setOpen(false);
    }
    document.addEventListener("click", onDocClick);
    return () => document.removeEventListener("click", onDocClick);
  }, []);

  useEffect(() => {
    if (!g.state.weeklyChallenge.active && !g.state.weeklyChallenge.completedAt) {
      g.startWeeklyChallenge();
    }
  }, []);

  useEffect(() => {
    const delta = g.state.xp - (prevXp.current ?? 0);
    const leveledUp = g.currentLevel > (prevLevel.current ?? 0);

    if (delta > 0 || leveledUp) {
      // show toast for 2.5s
      setXpToast({ delta: Math.max(delta, 0), leveledUp, ts: Date.now() });
      clearTimeout(toastTimer.current);
      toastTimer.current = setTimeout(() => setXpToast(null), 2500);
    }

    prevXp.current = g.state.xp;
    prevLevel.current = g.currentLevel;

    return () => clearTimeout(toastTimer.current);
  }, [g.state.xp, g.currentLevel]);

  const handleLogout = () => {
    logout();
    navigate("/");
    showAlert("You have successfully logged out!", "success");
  };

  const isPro = (() => {
    const sub = user?.subscription;
    if (!sub) return false;

    // handle if subscription is stored as an array or single object
    const s = Array.isArray(sub) ? sub[0] : sub;
    const type = s?.type ?? s?.subscription_type;
    const status = s?.status ?? s?.subscription_status;
    const endsAt = s?.current_period_end ? new Date(s.current_period_end) : null;

    return (
      type === 'pro' &&
      status === 'active' &&
      (!endsAt || endsAt > new Date())
    );
  })();
  const proOutline = "border-2 border-yellow-400 bg-yellow-100 dark:bg-yellow-900/10";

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
              className={`hidden md:flex items-center gap-6 text-sm md:text-base ${scrolled ? "text-gray-700" : "text-white"
                }`}
            >
              {user ? (
                <>
                  {/* Level/Streak + XP bar */}
                  <div className="hidden sm:flex items-center gap-3">
                    <span className={`inline-flex items-center gap-1 text-xs px-2 py-1 rounded-full ${scrolled ? "bg-gray-100 text-gray-700" : "bg-white/20 text-white"
                      } ${isPro ? "ring-1 ring-yellow-400" : ""}`}>
                      L{g.currentLevel} • 🔥 {g.state.streak.days}d
                    </span>

                    <XpBarRPG
                      ratio={g.xpProgress.ratio}
                      level={g.currentLevel}
                      into={g.xpProgress.intoLevel}
                      toNext={g.xpProgress.toNext}
                      isPro={isPro}
                      compact={false}
                    />
                  </div>

                  {/* Avatar + dropdown */}
                  <div className="relative" ref={menuRef}>
                    <button
                      onClick={() => setOpen(v => !v)}
                      className="flex items-center gap-2 rounded-full focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      aria-haspopup="menu"
                      aria-expanded={open ? "true" : "false"}
                    >
                      <div className={isPro ? proOutline + " rounded-full" : ""}>
                        <Avatar user={user} size={32} />
                      </div>
                    </button>

                    {xpToast && (
                      <div
                        className={`
        absolute right-0 top-full mt-2
        rounded-xl shadow-lg ring-1 ring-black/10 z-50
        bg-white text-gray-800
        px-3 py-2 text-xs
        animate-[fadein_.15s_ease-out]
      `}
                        style={{ minWidth: 160 }}
                      >
                        <div className="flex items-center gap-2">
                          {/* Icon-ish chip */}
                          <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-indigo-600 text-white">
                            {xpToast.leveledUp ? "⬆️" : "★"}
                          </span>

                          <div className="leading-tight">
                            {xpToast.leveledUp ? (
                              <>
                                <div className="font-semibold">Level Up!</div>
                                <div>Now Level {g.currentLevel}</div>
                              </>
                            ) : (
                              <>
                                <div className="font-semibold">XP +{xpToast.delta}</div>
                                <div>
                                  {g.xpProgress.intoLevel}/{g.nextLevelAt - g.xpProgress.toNext} to next
                                </div>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    )}

                    {open && (
                      <div
                        role="menu"
                        className="absolute right-0 mt-2 w-48 rounded-xl bg-white text-gray-800 shadow-lg ring-1 ring-black/10 overflow-hidden z-50"
                      >
                        <div className="px-3 py-2 border-b">
                          <p className="text-sm font-medium truncate text-gray-900">
                            {user.firstName || user.email}
                          </p>
                          <p className="text-xs text-gray-500">
                            L{g.currentLevel} • {g.xpProgress.intoLevel}/
                            {g.nextLevelAt - g.xpProgress.toNext} XP
                          </p>
                        </div>
                        <Link
                          to="/profile"
                          className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
                          onClick={() => setOpen(false)}
                        >
                          Profile
                        </Link>
                        {!isPro && (
                          <Link
                            to="/pricing"
                            className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
                            onClick={() => setOpen(false)}
                          >
                            Upgrade
                          </Link>
                        )}
                        <button
                          onClick={() => {
                            handleLogout();
                            setOpen(false);
                          }}
                          className="w-full text-left px-4 py-2 text-sm hover:bg-gray-50"
                        >
                          Logout
                        </button>
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <>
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
                  <div className="text-xs opacity-80">
                    Level {g.currentLevel} • Streak {g.state.streak.days}d
                  </div>
                  <div className="mt-2">
                    <XpBarRPG
                      ratio={g.xpProgress.ratio}
                      level={g.currentLevel}
                      into={g.xpProgress.intoLevel}
                      toNext={g.xpProgress.toNext}
                      isPro={isPro}
                      compact
                    />
                  </div>
                  <Link to="/profile" className="block hover:underline">
                    Profile
                  </Link>
                  {!isPro && (
                    <Link
                      to="/pricing"
                      className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
                      onClick={() => setOpen(false)}
                    >
                      Upgrade
                    </Link>
                  )}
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
