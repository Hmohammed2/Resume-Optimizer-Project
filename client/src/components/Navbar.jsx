import { useState } from "react";
import { Menu, X } from "lucide-react"; // optional: install lucide-react for icons

export default function Navbar() {
  const [darkMode, setDarkMode] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <nav className="bg-white dark:bg-gray-900 shadow-md transition-colors duration-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo */}
          <h1 className="text-2xl font-semibold tracking-tight text-gray-900 dark:text-white">
            <a href="/">AI Resume Optimizer</a>
          </h1>

          {/* Desktop Menu */}
          <div className="hidden md:flex items-center gap-6 text-sm md:text-base text-gray-700 dark:text-gray-300">
            <a href="/pricing" className="hover:text-blue-600 dark:hover:text-blue-400 transition">
              Pricing
            </a>
            <a href="#register" className="hover:text-blue-600 dark:hover:text-blue-400 transition">
              Register
            </a>
            <a href="#login" className="hover:text-blue-600 dark:hover:text-blue-400 transition">
              Login
            </a>
            <button
              onClick={() => setDarkMode(!darkMode)}
              className="ml-4 flex items-center gap-2 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 transition"
            >
              {darkMode ? "☀️ Light Mode" : "🌙 Dark Mode"}
            </button>
          </div>

          {/* Mobile Hamburger Button */}
          <div className="md:hidden flex items-center">
            <button onClick={() => setMenuOpen(!menuOpen)} className="text-gray-700 dark:text-gray-300">
              {menuOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        {menuOpen && (
          <div className="md:hidden mt-2 space-y-2 pb-4 text-gray-700 dark:text-gray-300">
            <a href="/pricing" className="block hover:text-blue-600 dark:hover:text-blue-400 transition">
              Pricing
            </a>
            <a href="#register" className="block hover:text-blue-600 dark:hover:text-blue-400 transition">
              Register
            </a>
            <a href="#login" className="block hover:text-blue-600 dark:hover:text-blue-400 transition">
              Login
            </a>
            <button
              onClick={() => setDarkMode(!darkMode)}
              className="w-full text-left px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition"
            >
              {darkMode ? "☀️ Light Mode" : "🌙 Dark Mode"}
            </button>
          </div>
        )}
      </div>
    </nav>
  );
}
