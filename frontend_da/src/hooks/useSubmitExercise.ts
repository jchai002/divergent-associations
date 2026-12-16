import { useCallback } from 'react';

import { useApi } from './useApi';

import { submitExerciseAPI } from '~/utils/api';

export const useSubmitExercise = () => {
  const { callApi, loading } = useApi();

  const submitExercise = useCallback(
    async (params: { exerciseId: string; words: string[]; timer: number }) => {
      return await callApi(
        () => submitExerciseAPI(params),
        'Exercise submitted successfully'
      );
    },
    [callApi] // Only re-create if `callApi` changes
  );

  return { submitExercise, loading };
};
