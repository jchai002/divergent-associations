import { useCallback } from 'react';
import { useApi } from './useApi';
import { createClassSessionAPI, getInstructorClassSessionAPI } from '~/utils/api';
import { useNotification } from '~/contexts/NotificationContext';
import { ERROR } from '~/utils/constants';

export const useInstructorClassSession = () => {
  const { callApi, loading } = useApi();
  const { notify } = useNotification();
  // Function to create a new class session
  const createClassSession = useCallback(
    async () => {
      return await callApi(
        () => createClassSessionAPI(),
        'Class session created successfully'
      );
    },
    [callApi]
  );

  // Function to fetch a class session by invite code
  const getInstructorClassSession = useCallback(
    async (params: { inviteCode: string }) => {
      if (!params.inviteCode) {
        notify('No invite code provided', ERROR);
      }
      return await callApi(
        () => getInstructorClassSessionAPI(params),
        'Class session fetched successfully'
      );
    },
    [callApi]
  );

  return { createClassSession, getInstructorClassSession, loading };
};
