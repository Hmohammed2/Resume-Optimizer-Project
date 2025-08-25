import { motion } from 'framer-motion';
import { useAuth } from './contexts/AuthContext';
import { useNavigate, Link } from 'react-router-dom';

const Footer = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  // Define two nav arrays:
  const loggedOutLinks = [
    { to: '/', label: 'Home' },
    { to: '/register', label: 'Register' },
    { to: '/pricing', label: 'Pricing' },
  ];

  const loggedInLinks = [
    { to: '/', label: 'Home' },
    { to: '/dashboard', label: 'Dashboard' },
    { to: '#', label: 'Logout', onClick: () => { logout(); navigate('/'); } },
  ];

  const linksToRender = user ? loggedInLinks : loggedOutLinks;

  return (
    <footer className="bg-[#14485A] text-white py-12">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8 }}
      >
        <div className="container mx-auto px-4 grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Logo & Description */}
          <div className="md:px-8">
            <img src={`/app/logo.webp`} alt="Logo" className="w-32 h-auto mb-4 rounded-lg" />
          </div>

          {/* Navigation Links */}
          <div>
            <h4 className="text-xl font-semibold mb-4 px-4 md:px-0">Explore</h4>
            <ul className="space-y-2 px-4 md:px-0">
              {linksToRender.map(({ to, label, onClick }) => (
                <li key={label}>
                  {onClick ? (
                    <button
                      onClick={onClick}
                      className="hover:text-gray-200 transition-colors duration-200"
                    >
                      {label}
                    </button>
                  ) : (
                    <Link
                      to={to}
                      className="hover:text-gray-200 transition-colors duration-200"
                    >
                      {label}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Legal Links */}
        <div className="container mx-auto px-4 mt-8 text-center space-x-6">
          <a href="/terms" className="text-gray-400 hover:text-gray-200 transition-colors duration-200">Terms &amp; Conditions</a>
          <a href="/privacy" className="text-gray-400 hover:text-gray-200 transition-colors duration-200">Privacy Policy</a>
          {/* <a href="/cookies" className="text-gray-400 hover:text-gray-200 transition-colors duration-200">Cookies Policy</a> */}
        </div>

        {/* Copyright */}
        <div className="border-t border-gray-700 mt-6 pt-6">
          <p className="text-center text-gray-400">&copy; {new Date().getFullYear()} AIElevateCV. All rights reserved.</p>
        </div>
      </motion.div>
    </footer>
  );
};

export default Footer;