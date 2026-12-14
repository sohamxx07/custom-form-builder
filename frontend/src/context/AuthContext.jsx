import React, { createContext, useContext, useEffect, useState } from 'react';
import api from '../api/axios';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [token, setToken] = useState(() => localStorage.getItem('token') || null);
  const [user, setUser] = useState(() => {
    try {
      const savedUser = localStorage.getItem('user');
      return savedUser ? JSON.parse(savedUser) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(false);

  const [authSyncing, setAuthSyncing] = useState(() => Boolean(localStorage.getItem('token')));

  useEffect(() => {
    const handleAuthExpired = () => {
      setToken(null);
      setUser(null);
      setAuthSyncing(false);
    };

    window.addEventListener('cloudforms:auth-expired', handleAuthExpired);
    return () => {
      window.removeEventListener('cloudforms:auth-expired', handleAuthExpired);
    };
  }, []);

  useEffect(() => {
    if (!token) {
      setAuthSyncing(false);
      return;
    }
    let mounted = true;
    setAuthSyncing(true);
    api
      .get('/auth/me')
      .then((res) => {
        if (!mounted || !res.data?.data) return;
        const freshUser = res.data.data;
        setUser(freshUser);
        try {
          localStorage.setItem('user', JSON.stringify(freshUser));
        } catch {}
      })
      .catch(() => {
        // Non-blocking fallback; 401 is handled safely by axios interceptor
      })
      .finally(() => {
        if (mounted) setAuthSyncing(false);
      });
    return () => {
      mounted = false;
    };
  }, [token]);

  const login = async (email, password, recaptchaToken = null) => {
    setLoading(true);
    try {
      const response = await api.post('/auth/login', { email, password, recaptchaToken });
      const { user: userData, token: userToken } = response.data.data;

      setToken(userToken);
      setUser(userData);
      localStorage.setItem('token', userToken);
      localStorage.setItem('user', JSON.stringify(userData));

      return { success: true, user: userData };
    } catch (error) {
      const message = error.response?.data?.message || 'Login failed. Please check your credentials.';
      return { success: false, message };
    } finally {
      setLoading(false);
    }
  };

  const register = async (name, email, password, recaptchaToken = null) => {
    setLoading(true);
    try {
      const response = await api.post('/auth/register', { name, email, password, recaptchaToken });
      return { success: true, message: response.data.message };
    } catch (error) {
      const message = error.response?.data?.message || 'Registration failed. Please try again.';
      return { success: false, message };
    } finally {
      setLoading(false);
    }
  };

  const loginWithGoogle = async (credential, optionalPassword = null, recaptchaToken = null) => {
    setLoading(true);
    try {
      const response = await api.post('/auth/google', {
        token: credential,
        credential,
        password: optionalPassword,
        recaptchaToken,
      });
      const { user: userData, token: userToken } = response.data.data;

      setToken(userToken);
      setUser(userData);
      localStorage.setItem('token', userToken);
      localStorage.setItem('user', JSON.stringify(userData));

      return { success: true, user: userData };
    } catch (error) {
      const errorData = error.response?.data;
      const message = errorData?.message || 'Google sign-in failed. Please try again.';
      return {
        success: false,
        error: errorData?.error || 'GOOGLE_AUTH_FAILED',
        message,
        requiresPassword: Boolean(errorData?.requiresPassword),
      };
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  };

  return (
    <AuthContext.Provider
      value={{
        token,
        user,
        isAuthenticated: !!token,
        isCreator: user?.role === 'user',
        isSuperAdmin: user?.role === 'superadmin',
        authSyncing,
        loading,
        login,
        register,
        loginWithGoogle,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
