import React, { createContext, useContext, useState, useEffect } from 'react';

import { useRouter } from 'next/router';

import { useNotification } from './NotificationContext';

import { useApi } from '~/hooks/useApi';
import { User } from '~/interfaces/UserInterface';
import { loginAPI, logoutAPI, getUserDetailsAPI, getToken, getRefreshToken } from '~/utils/api';
import { ERROR, ROLES } from '~/utils/constants';
import saveUserToLocalStorage from '~/utils/saveUserToLocalStorage';

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  setIsAuthenticated: React.Dispatch<React.SetStateAction<boolean>>;
  login: (credentials: { email: string; password: string }) => Promise<void>;
  logout: () => void;
  setUser: React.Dispatch<React.SetStateAction<User | null>>;
  loading: boolean;
  setLoading: React.Dispatch<React.SetStateAction<boolean>>;
  surveyCompleted: boolean | null;
  setSurveyCompleted: React.Dispatch<React.SetStateAction<boolean | null>>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<User | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);
  const [surveyCompleted, setSurveyCompleted] = useState<boolean | null>(null);
  const router = useRouter();
  const { notify } = useNotification();
  const { callApi } = useApi();

  useEffect(() => {
    // Rehydrate authentication state on app load
    // For trial users, check sessionStorage first, then localStorage
    // For regular users, check localStorage first, then sessionStorage
    let token = localStorage.getItem('token');
    let isTrialUser = false;

    // Check if we have user data in sessionStorage (indicating trial user)
    const sessionUser = sessionStorage.getItem('storedUser');
    if (sessionUser) {
      try {
        const userData = JSON.parse(sessionUser);
        if (userData.is_trial_instructor || userData.is_trial_student) {
          isTrialUser = true;
          // For trial users, prefer sessionStorage token
          const sessionToken = sessionStorage.getItem('token');
          if (sessionToken) {
            token = sessionToken;
          }
          // Clean up localStorage data for trial users
          localStorage.removeItem('storedUser');
        }
      } catch (e) {
        console.error('Error parsing session user data', e);
      }
    }

    // If we have localStorage user data but no sessionStorage data, check if it's a trial user
    const localUser = localStorage.getItem('storedUser');
    if (localUser && !sessionUser) {
      try {
        const userData = JSON.parse(localUser);
        if (userData.is_trial_instructor || userData.is_trial_student) {
          // This shouldn't happen, but clean up if it does
          localStorage.removeItem('storedUser');
          localStorage.removeItem('token');
          localStorage.removeItem('refreshToken');
          token = null;
        }
      } catch (e) {
        console.error('Error parsing localStorage user data', e);
      }
    }

    // Try localStorage first, then sessionStorage, then cookies
    let storedSurveyStatus = localStorage.getItem('surveyCompleted');

    // If not in localStorage, try sessionStorage
    if (!storedSurveyStatus) {
      storedSurveyStatus = sessionStorage.getItem('surveyCompleted');
    }

    // If still not found, check cookies
    if (!storedSurveyStatus) {
      const cookies = document.cookie.split(';');
      for (let i = 0; i < cookies.length; i++) {
        const cookie = cookies[i].trim();
        if (cookie.startsWith('surveyCompleted=')) {
          storedSurveyStatus = cookie.substring(
            'surveyCompleted='.length,
            cookie.length
          );
          break;
        }
      }
    }

    if (storedSurveyStatus) {
      setSurveyCompleted(storedSurveyStatus === 'true');
    }

    if (token) {
      setIsAuthenticated(true);
      fetchUserData(); // Fetch user details
    } else {
      setLoading(false);
    }
  }, []);

  const fetchUserData = async () => {
    const token = getToken(); // Use the getToken function that checks both storage locations
    if (!token) {
      setLoading(false);
      return;
    }
    try {
      const userData = await getUserDetailsAPI();
      const storage = userData.is_trial_instructor || userData.is_trial_student ? sessionStorage : localStorage;
      saveUserToLocalStorage(userData, setUser, storage); // Use utility function
      setIsAuthenticated(true);

      // Clean up user data from other storage location
      if (storage === sessionStorage) {
        localStorage.removeItem('storedUser');
      } else {
        sessionStorage.removeItem('storedUser');
      }

      if (userData?.details?.has_survey_response !== undefined) {
        setSurveyCompleted(userData.details.has_survey_response);
      }

      // Check if we're on a login page (either /login or /login/[username])
      const pathSegments = router.pathname.split('/');
      const isOnLoginPage = pathSegments.includes('login');

      if (isOnLoginPage) {
        // Redirect based on role
        if (userData?.role === ROLES.STUDENT) {
          router.push('/student');
        } else if (userData?.role === ROLES.INSTRUCTOR) {
          router.push('/instructor');
        }
      }
    } catch (error) {
      notify('Failed to fetch user details', ERROR);
    } finally {
      setLoading(false);
    }
  };

  // Login function
  const login = async (credentials: { email: string; password: string }) => {
    const response = await callApi(
      () => loginAPI(credentials),
      'successful login'
    );
    if (response) {
      // Only proceed if login was successful
      await fetchUserData();
    }
  };

  // Logout function
  const logout = () => {
    logoutAPI();
    localStorage.removeItem('storedUser');
    sessionStorage.removeItem('storedUser');
    localStorage.removeItem('currentClassSession');
    localStorage.removeItem('currentStudentSession');
    localStorage.removeItem('surveyCompleted');
    sessionStorage.removeItem('surveyCompleted');
    document.cookie = 'surveyCompleted=; path=/; max-age=0';
    setIsAuthenticated(false);
    setUser(null);
    setSurveyCompleted(null);
    router.push('/'); // Redirect to home or login
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated,
        setIsAuthenticated,
        login,
        logout,
        setUser,
        loading,
        setLoading,
        surveyCompleted,
        setSurveyCompleted,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

// Custom hook to use the auth context
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
