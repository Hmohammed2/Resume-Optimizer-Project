import { useState } from "react";

export default function Navbar() {
    const [darkMode, setDarkMode] = useState(false);

    return (
        <nav className="flex justify-between items-center px-6 py-4 shadow-md bg-white dark:bg-gray-900 transition-colors duration-300">
            {/* Logo / Title */}
            <h1 className="text-2xl md:text-3xl font-semibold tracking-tight text-gray-900 dark:text-white">
                AI Resume Optimizer
            </h1>

            {/* Navigation Links */}
            <div className="flex items-center gap-6 text-sm md:text-base text-gray-700 dark:text-gray-300">
                <a href="/pricing" className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors duration-200">
                    Pricing
                </a>
                <a href="#register" className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors duration-200">
                    Register
                </a>
                <a href="#login" className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors duration-200">
                    Login
                </a>
                <button
                    onClick={() => setDarkMode(!darkMode)}
                    className="ml-4 flex items-center gap-2 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors duration-200"
                >
                    {darkMode ? "☀️ Light Mode" : "🌙 Dark Mode"}
                </button>
            </div>
        </nav>
    );
}
