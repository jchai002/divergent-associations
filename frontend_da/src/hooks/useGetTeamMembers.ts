import { useCallback } from 'react';
import { useApi } from './useApi';
import { getTeamMembersAPI } from '~/utils/api';

export const useGetTeamMembers = () => {
  const { callApi, loading } = useApi();

  const getTeamMembers = useCallback(
    async (params: { exerciseId: string }) => {
      return await callApi(
        () => getTeamMembersAPI(params),
        'Team members loaded successfully'
      );
    },
    [callApi] // Ensures `getTeamMembers` only re-creates if `callApi` changes
  );

  return { getTeamMembers, loading };
};
