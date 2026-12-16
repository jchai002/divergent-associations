import { useCallback } from 'react';
import { useApi } from './useApi';
import { listExercisesAPI } from '~/utils/api';

export const useListExercises = () => {
  const { callApi, loading } = useApi();

  const listExercises = useCallback(
    async (params: { studentSessionId: string }) => {
      return await callApi(
        () => listExercisesAPI(params)
      );
    },
    [callApi] // Ensures `listExercises` remains stable if `callApi` doesn't change
  );

  return { listExercises, loading };
};
