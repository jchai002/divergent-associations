import { useCallback } from 'react';
import { useApi } from './useApi';
import { registerInstructorAPI } from '~/utils/api';
import { useNotification } from '~/contexts/NotificationContext';
import { ERROR } from '~/utils/constants';

export const useRegisterInstructor = () => {
  const { callApi, loading } = useApi();
  const { notify } = useNotification();

  const registerInstructor = useCallback(
    async (params: {
      authorizationCode: string;
      firstName: string;
      lastName: string;
      email: string;
      password: string;
    }) => {
      try {
        return await callApi(
          () => registerInstructorAPI(params),
          'Instructor registered successfully'
        );
      } catch (error: any) {
        const errorMessage = error.message || 'An unexpected error occurred.';
        if (errorMessage === 'Invalid authorization code.') {
          notify('The authorization code is invalid.', ERROR);
        } else if (errorMessage === 'Authorization code has already been used.') {
          notify('The authorization code has already been used.', ERROR);
        } else if (errorMessage === 'Instructor account already exists. Please login.') {
          notify('Instructor account already exists. Please login.', ERROR);
        } else {
          notify('Failed to register instructor. Please try again.', ERROR);
        }
        throw error;
      }
    },
    [callApi, notify]
  );

  return { registerInstructor, loading };
};
