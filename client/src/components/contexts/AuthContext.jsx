import React, { createContext, useContext, useEffect, useState, useMemo, useCallback } from "react";

/**
 * Context for authentication management.
 * Provides user state, login, logout, and token verification.
 */
const AuthContext = createContext();

/**
 * AuthProvider component that manages authentication state.
 * Wraps around the application or parts where authentication is required.
 *
 * @component
 * @param {Object} props - Component props.
 * @param {React.ReactNode} props.children - The child components.
 * @returns {JSX.Element} The authentication provider component.
 */
export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const backendUrl = import.meta.env.VITE_BACKEND_URL;

  /**
   * Attempts to refresh the user's access token using a stored refresh token.
   *
   * @async
   * @function
   * @returns {Promise<boolean>} True if refresh succeeded, false otherwise.
   */
  const refreshToken = useCallback(async () => {
    try {
      const res = await fetch(`${backendUrl}/api/auth/refresh-token`, {
        method: "POST",
        credentials: "include",
      });
      return res.ok;
    } catch {
      return false;
    }
  }, [backendUrl]);

  /**
   * Verifies the authentication token and retrieves user details.
   *
   * @async
   * @function
   * @returns {Promise<{ userId: string, username: string, email: string, role: string } | null>}
   */
  const verifyToken = useCallback(async () => {
    try {
      const res = await fetch(`${backendUrl}/api/auth/verify-token`, {
        method: "GET",
        credentials: "include",
      });

      const data = await res.json();

      if (res.ok && data.valid) {
        const { userId, username, role, gender } = data;
        return { userId, username, role, gender };
      }

      // Try refresh if token is invalid
      if (await refreshToken()) {
        const retry = await fetch(`${backendUrl}/api/auth/verify-token`, {
          method: "GET",
          credentials: "include",
        });

        const retryData = await retry.json();
        if (retry.ok && retryData.valid) {
          const { userId, username, role, gender } = retryData;
          return { userId, username, role, gender };
        }
      }
    } catch {
      return null;
    }

    return null;
  }, [refreshToken, backendUrl]);

  /**
   * Verifies the token and fetches additional user data if authenticated.
   *
   * @async
   * @function
   * @returns {Promise<Object|null>} The merged user object or null if authentication fails.
   */
  const verifyTokenAndFetchData = useCallback(async () => {
    setLoading(true);
    const baseUser = await verifyToken();
    if (!baseUser) {
      setUser(null);
      setLoading(false);
      return null;
    }

    try {
      const res = await fetch(`${backendUrl}/api/user/user/${baseUser.userId}`, {
        method: "GET",
        credentials: "include",
      });

      const profile = await res.json();
      const merged = { ...baseUser, ...profile };
      setUser(merged);
      return merged;
    } catch {
      setUser(baseUser);
      return baseUser;
    } finally {
      setLoading(false);
    }
  }, [verifyToken, backendUrl]);

  useEffect(() => {
    verifyTokenAndFetchData();
  }, []);

  /**
   * Logs in the user by verifying credentials.
   *
   * @async
   * @function
   * @param {string} email - User's email.
   * @param {string} password - User's password.
   * @throws {Error} Throws an error if login fails.
   */
  const login = async (email, password) => {
    const emailStr = typeof email === 'string' ? email : '';
    const lowerCaseEmail = emailStr.trim().toLowerCase();

    const payload = {
      email: lowerCaseEmail,
      password,
    };

    try {
      const res = await fetch(`${backendUrl}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        const fetchedUser = await verifyTokenAndFetchData();
        if (!fetchedUser) throw new Error("User verification failed");
      } else {
        const data = await res.json();
        let errorMessage = data?.message || "Login failed!";
        if (res.status === 429) {
          errorMessage = "Too many login attempts. Please try again later.";
        }
        throw new Error(errorMessage);
      }
    } catch (error) {
      console.error("Login error:", error);
      throw error;
    }
  };

  /**
   * Logs out the user and clears authentication state.
   *
   * @async
   * @function
   */
  const logout = async () => {
    try {
      await fetch(`${backendUrl}/api/auth/logout`, {
        method: "POST",
        credentials: "include",
      });
      setUser(null);
    } catch (err) {
      console.error("Logout failed:", err);
    } finally {
      setLoading(false);
    }
  };

  /**
   * Sends a password reset email by calling the backend endpoint.
   * The backend endpoint should handle email generation and sending.
   *
   * @param {string} email - The email address of the user who wants to reset their password.
   * @returns {Promise<Object>} - Returns response data if successful.
   * @throws {Error} - Throws an error if the process fails.
   */
  const resetPassword = async (email) => {
    try {
      const res = await fetch(`${backendUrl}/api/auth/reset-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });

      if (res.ok) {
        return await res.json();
      } else {
        throw new Error("Reset password failed!");
      }
    } catch (error) {
      console.error("Reset password error:", error);
      throw new Error("Reset password process failed!");
    }
  };

  /**
   * Changes the user's password.
   *
   * @param {string} token - The reset token provided by email.
   * @param {string} newPassword - The new password the user wants to set.
   * @returns {Promise<Object>} - The response data from the backend.
   * @throws {Error} - Throws an error if the password change process fails.
   */
  const changePassword = async (token, newPassword) => {
    try {
      const res = await fetch(`${backendUrl}/api/auth/change-password/${token}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ newPassword }),
      });

      if (res.ok) {
        return await res.json();
      } else {
        throw new Error("Change password failed!");
      }
    } catch (error) {
      console.error("Change password error:", error);
      throw new Error("Change password process failed!");
    }
  };

  const contextValue = useMemo(() => ({
    user,
    loading,
    login,
    logout,
    resetPassword,
    changePassword,
  }), [user]);

  return <AuthContext.Provider value={contextValue}>{children}</AuthContext.Provider>;
};

/**
 * Custom hook to access authentication context.
 *
 * @function
 * @returns {{
 *   user: { userId: string, username: string, email: string, role: string } | null,
 *   login: Function,
 *   logout: Function,
 *   resetPassword: Function,
 *   changePassword: Function
 * }} - Returns authentication state and methods.
 */
export const useAuth = () => useContext(AuthContext);
