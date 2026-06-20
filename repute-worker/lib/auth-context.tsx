import React, { createContext, useContext, useState, useEffect } from 'react';
import { apiFetch, setAuthToken, clearAuthToken, getAuthToken } from './api';

interface User {
  id: string;
  phone: string;
  name: string;
  platforms: string[];
  photo_url: string;
}

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isNewUser: boolean;
  signup: (phone: string) => Promise<{ success: boolean; isNewUser: boolean; otp?: string }>;
  verifyOtp: (phone: string, code: string) => Promise<void>;
  updateProfile: (name: string, platforms: string[]) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isNewUser, setIsNewUser] = useState(false);

  useEffect(() => {
    restoreSession();
  }, []);

  const restoreSession = async () => {
    try {
      const token = await getAuthToken();
      if (token) {
        // Fetch user profile to verify token validity
        const data = await apiFetch('/api/profile');
        if (data.success && data.user) {
          setUser(data.user);
          setIsAuthenticated(true);
        } else {
          await clearAuthToken();
        }
      }
    } catch (error) {
      console.log('[AUTH] No valid saved session found:', error);
      await clearAuthToken();
    } finally {
      setIsLoading(false);
    }
  };

  const signup = async (phone: string) => {
    try {
      const data = await apiFetch('/api/auth/signup', {
        method: 'POST',
        body: { phone },
      });
      return {
        success: data.success,
        isNewUser: data.isNewUser,
        otp: data.otp,
      };
    } catch (error) {
      console.error('[AUTH] Signup request failed:', error);
      throw error;
    }
  };

  const verifyOtp = async (phone: string, code: string) => {
    try {
      const data = await apiFetch('/api/auth/otp/verify', {
        method: 'POST',
        body: { phone, code },
      });
      if (data.success && data.token) {
        await setAuthToken(data.token);
        setUser(data.user);
        setIsAuthenticated(true);
        setIsNewUser(data.isNewUser);
      } else {
        throw new Error(data.error || 'Verification failed');
      }
    } catch (error) {
      console.error('[AUTH] OTP verify failed:', error);
      throw error;
    }
  };

  const updateProfile = async (name: string, platforms: string[]) => {
    try {
      const data = await apiFetch('/api/profile', {
        method: 'PUT',
        body: { name, platforms },
      });
      if (data.success && data.user) {
        setUser(data.user);
      } else {
        throw new Error(data.error || 'Profile update failed');
      }
    } catch (error) {
      console.error('[AUTH] Profile update failed:', error);
      throw error;
    }
  };

  const logout = async () => {
    await clearAuthToken();
    setUser(null);
    setIsAuthenticated(false);
    setIsNewUser(false);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated,
        isLoading,
        isNewUser,
        signup,
        verifyOtp,
        updateProfile,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
