import { useCallback } from 'react';
import { useApi } from './useApi';
import { generateInviteCodeAPI } from '~/utils/api';

export const useGenerateInviteCode = () => {
  const { callApi, loading } = useApi();

  const generateInviteCode = useCallback(
    async (params: { exerciseId: string }) => {
      return await callApi(
        () => generateInviteCodeAPI(params),
        'Invite code generated successfully'
      );
    },
    [callApi] // Only re-create if `callApi` changes
  );

  return { generateInviteCode, loading };
};
