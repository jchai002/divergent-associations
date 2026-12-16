import { useCallback } from 'react';

import { useApi } from './useApi';

import { registerStudentAPI } from '~/utils/api';

export const useRegisterStudent = () => {
  const { callApi, loading } = useApi();

  const registerStudent = useCallback(
    async (params: {
      inviteCode: string;
      firstName: string;
      lastName: string;
      email: string;
      password: string;
      isTestAccount?: boolean; // Optional parameter
    }) => {
      return await callApi(
        () => registerStudentAPI(params),
        'Student registered successfully'
      );
    },
    [callApi] // Only re-create if `callApi` changes
  );

  return { registerStudent, loading };
};
