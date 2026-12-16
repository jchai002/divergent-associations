import React, {
  createContext,
  useContext,
  useCallback,
  useState,
  useEffect,
} from 'react';

import { useApi } from '~/hooks/useApi';
import { setActiveExerciseAPI, getCurrentExerciseAPI } from '~/utils/api';

// Define the context type
interface SessionContextType {
  currentExercise: string | null;
  currentClassSession: string | null;
  currentStudentSession: string | null; // Added to track the current student session
  setActiveExercise: (params: {
    inviteCode: string;
    activeExercise: string | null;
  }) => Promise<any>;
  fetchCurrentExercise: (params?: { inviteCode?: string }) => Promise<any>;
  setCurrentClassSession: (classSessionId: string) => void;
  setCurrentStudentSession: (studentSessionId: string) => void; // New setter
  getCurrentClassSession: () => string | null;
  getCurrentStudentSession: () => string | null; // New getter
  loading: boolean;
}
// Create the context
const SessionContext = createContext<SessionContextType | undefined>(undefined);

// Simple request cache to prevent duplicate calls
const requestCache: {
  [key: string]: {
    timestamp: number;
    promise?: Promise<any>;
  };
} = {};

// Cache timeout - how long to consider a previous request valid (in milliseconds)
const CACHE_TIMEOUT = 1000;

// Provider component
export const SessionProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const { callApi, loading } = useApi();
  const [currentExercise, setCurrentExercise] = useState<string | null>(null);
  const [currentClassSession, setCurrentClassSessionState] = useState<
    string | null
  >(null);
  const [currentStudentSession, setCurrentStudentSessionState] = useState<
    string | null
  >(null);

  // Helper to save the current class session to local storage
  const saveClassSessionToLocalStorage = (classSessionId: string) => {
    if (classSessionId === '') {
      localStorage.removeItem('currentClassSession');
      setCurrentClassSessionState(null);
      return;
    }
    localStorage.setItem('currentClassSession', classSessionId);
    setCurrentClassSessionState(classSessionId);
  };

  // Helper to save the current student session to local storage
  const saveStudentSessionToLocalStorage = (studentSessionId: string) => {
    if (studentSessionId === '') {
      localStorage.removeItem('currentStudentSession');
      setCurrentStudentSessionState(null);
      return;
    }
    localStorage.setItem('currentStudentSession', studentSessionId);
    setCurrentStudentSessionState(studentSessionId);
  };

  // Helper to get the current class session from local storage
  const getCurrentClassSession = (): string | null => {
    const storedSession = localStorage.getItem('currentClassSession');
    if (storedSession) {
      setCurrentClassSessionState(storedSession); // Update state from local storage
    }
    return storedSession;
  };

  // Helper to get the current student session from local storage
  const getCurrentStudentSession = (): string | null => {
    const storedSession = localStorage.getItem('currentStudentSession');
    if (storedSession) {
      setCurrentStudentSessionState(storedSession); // Update state from local storage
    }
    return storedSession;
  };

  // Initialize current sessions from local storage on mount
  useEffect(() => {
    const classSession = getCurrentClassSession();
    const studentSession = getCurrentStudentSession();

    // Only update states if values are found in localStorage
    if (classSession) setCurrentClassSessionState(classSession);
    if (studentSession) setCurrentStudentSessionState(studentSession);
  }, []);

  const setActiveExercise = useCallback(
    async (params: { inviteCode: string; activeExercise: string | null }) => {
      const response = await callApi(
        () => setActiveExerciseAPI(params),
        'Active exercise updated successfully'
      );
      if (response) {
        setCurrentExercise(params.activeExercise);
      }
    },
    [callApi]
  );

  const fetchCurrentExercise = useCallback(
    async (params?: { inviteCode?: string }) => {
      const { inviteCode } = params || {}; // Destructure inviteCode from params

      // Ensure `classSessionId` and `studentSessionId` are valid
      const apiParams = inviteCode
        ? { inviteCode }
        : currentClassSession && currentStudentSession
          ? {
            classSessionId: currentClassSession,
            studentSessionId: currentStudentSession,
          }
          : undefined;

      if (!apiParams) {
        console.error(
          'No inviteCode, classSessionId, or studentSessionId available to fetch exercise'
        );
        return;
      }

      // Create a cache key based on the request parameters
      const cacheKey = JSON.stringify(apiParams);
      const now = Date.now();

      // Check if we have a recent request in the cache
      if (
        requestCache[cacheKey] &&
        now - requestCache[cacheKey].timestamp < CACHE_TIMEOUT &&
        requestCache[cacheKey].promise
      ) {
        // Return the cached promise if it's recent enough
        return requestCache[cacheKey].promise;
      }

      // Create a new promise for this request
      const promise = callApi(() => getCurrentExerciseAPI(apiParams)).then(
        (response) => {
          if (response) {
            setCurrentExercise(response.active_exercise);
          }
          return response;
        }
      );

      // Store the request in the cache
      requestCache[cacheKey] = {
        timestamp: now,
        promise,
      };

      return promise;
    },
    [callApi, currentClassSession, currentStudentSession]
  );

  return (
    <SessionContext.Provider
      value={{
        currentExercise,
        currentClassSession,
        currentStudentSession,
        setActiveExercise,
        fetchCurrentExercise,
        setCurrentClassSession: saveClassSessionToLocalStorage,
        setCurrentStudentSession: saveStudentSessionToLocalStorage,
        getCurrentClassSession,
        getCurrentStudentSession,
        loading,
      }}
    >
      {children}
    </SessionContext.Provider>
  );
};

// Hook to use the context
export const useSession = (): SessionContextType => {
  const context = useContext(SessionContext);
  if (!context) {
    throw new Error('useSession must be used within a SessionProvider');
  }
  return context;
};
