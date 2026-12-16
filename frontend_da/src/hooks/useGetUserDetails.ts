import { useCallback } from 'react';
import { useApi } from './useApi';
import { getUserDetailsAPI } from '~/utils/api';

export const useGetUserDetails = () => {
  const { callApi, loading } = useApi();

  const getUserDetails = useCallback(
    async () => {
      return await callApi(
        () => getUserDetailsAPI()
      );
    },
    [callApi]
  );

  return { getUserDetails, loading };
};
