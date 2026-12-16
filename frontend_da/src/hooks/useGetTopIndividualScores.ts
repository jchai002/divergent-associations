import { useCallback } from 'react';
import { useApi } from './useApi';
import { getTopIndividualScoresAPI } from '~/utils/api';

export const useGetTopIndividualScores = () => {
  const { callApi, loading } = useApi();

  const getTopIndividualScores = useCallback(
    async () => {
      return await callApi(
        () => getTopIndividualScoresAPI()
      );
    },
    [callApi]
  );

  return { getTopIndividualScores, loading };
};
