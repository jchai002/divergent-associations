import { useCallback } from 'react';
import { useApi } from './useApi';
import { getExerciseDetailAPI } from '~/utils/api';

export const useGetExerciseDetail = () => {
  const { callApi, loading } = useApi();

  const getExerciseDetail = useCallback(
    async (params: { exerciseId: string }) => {
      return await callApi(
        () => getExerciseDetailAPI(params)
      );
    },
    [callApi] // Only re-create if `callApi` changes
  );

  return { getExerciseDetail, loading };
};
