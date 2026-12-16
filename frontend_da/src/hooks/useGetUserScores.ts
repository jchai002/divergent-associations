import { useCallback } from 'react';
import { useApi } from './useApi';
import { getUserScoresAPI } from '~/utils/api';

export const useGetUserScores = () => {
  const { callApi, loading } = useApi();

  const getUserScores = useCallback(
    async ({ classSessionId }: { classSessionId: string }) => {
      return await callApi(
        () => getUserScoresAPI({ classSessionId })
      );
    },
    [callApi] // Ensures `getUserScores` only re-creates if `callApi` changes
  );

  return { getUserScores, loading };
};
