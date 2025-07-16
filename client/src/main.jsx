import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { AuthProvider } from './components/contexts/AuthContext.jsx';
import { AlertProvider } from './components/contexts/AlertContext.jsx';
import { BrowserRouter } from 'react-router-dom';

// Allows deeply nested context objects
const AppProviders = ({ children }) => {
  return (
    <AuthProvider>
      <AlertProvider>
        <BrowserRouter>
          {children}
        </BrowserRouter>
      </AlertProvider>
    </AuthProvider>
  );
};

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AppProviders>
      <App />
    </AppProviders>
  </StrictMode>,
)
