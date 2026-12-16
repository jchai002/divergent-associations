import { useCallback } from 'react';
import { useApi } from './useApi';
import { getMachineDataWordsAPI } from '~/utils/api';

export const useGetMachineDataWords = () => {
  const { callApi, loading } = useApi();

  const getMachineDataWords = useCallback(
    async (
      params: {
        modelName?: string;
        temperature?: number;
        promptName?: string;
        promptTask?: string;
        exerciseId: string; // Add exerciseId as a required parameter
      }
    ) => {
      return await callApi(
        () => getMachineDataWordsAPI(params),
        'Machine data words fetched successfully'
      );
    },
    [callApi] // This dependency ensures stability if `callApi` is stable
  );

  return { getMachineDataWords, loading };
};
