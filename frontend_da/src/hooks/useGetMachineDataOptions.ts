import { useCallback } from 'react';
import { useApi } from './useApi';
import { getMachineDataOptionsAPI } from '~/utils/api';

export const useGetMachineDataOptions = () => {
  const { callApi, loading } = useApi();

  const getMachineDataOptions = useCallback(
    async () => {
      return await callApi(
        getMachineDataOptionsAPI
      );
    },
    [callApi] // Only re-create if `callApi` changes
  );

  return { getMachineDataOptions, loading };
};
