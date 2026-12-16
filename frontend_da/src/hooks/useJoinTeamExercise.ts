import { useCallback } from 'react';
import { useApi } from './useApi';
import { joinTeamExerciseAPI } from '~/utils/api';

export const useJoinTeamExercise = () => {
  const { callApi, loading } = useApi();

  const joinTeamExercise = useCallback(
    async (params: { inviteCode: string, classSessionId: string }) => {
      return await callApi(
        () => joinTeamExerciseAPI(params),
        'Successfully joined the team exercise'
      );
    },
    [callApi] // Only re-create if `callApi` changes
  );

  return { joinTeamExercise, loading };
};
