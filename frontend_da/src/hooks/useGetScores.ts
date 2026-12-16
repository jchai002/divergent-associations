import { useCallback } from 'react';
import { useApi } from './useApi';
import { getScoresAPI } from '~/utils/api';

export const useGetScores = () => {
  const { callApi, loading } = useApi();

  const getScores = useCallback(
    async ({ global = false, classSessionId }: { global?: boolean, classSessionId: string }) => {
      return await callApi(
        () => getScoresAPI({ global, classSessionId })
      );
    },
    [callApi] // Ensures `getScores` only re-creates if `callApi` changes
  );

  return { getScores, loading };
};
