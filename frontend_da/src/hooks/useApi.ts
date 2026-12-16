import { useState, useCallback } from 'react';
import { useNotification } from '~/contexts/NotificationContext';
import { SUCCESS, ERROR } from '~/utils/constants';

export const useApi = () => {
  const { notify } = useNotification();
  const [loading, setLoading] = useState(false);

  const callApi = useCallback(
    async <T>(apiCall: () => Promise<T>, successMessage?: string): Promise<T | null> => {
      setLoading(true);
      try {
        const response = await apiCall();
        if (successMessage) {
          notify(successMessage, SUCCESS);
        }
        return response;
      } catch (error: any) {
        // Prioritize custom error messages
        const message =
          error.response?.data?.error || // Axios error with "error" field
          error.response?.data?.detail || // Axios error with "detail" field
          error.message || // Explicitly thrown Error
          'An unexpected error occurred'; // Fallback message

        notify(message, ERROR);
        return null;
      } finally {
        setLoading(false);
      }
    },
    [notify]
  );

  return { callApi, loading };
};
