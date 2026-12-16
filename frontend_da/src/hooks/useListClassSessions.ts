import { useCallback } from 'react';
import { useApi } from './useApi';
import { listClassSessionsAPI } from '~/utils/api';

export const useListClassSessions = () => {
  const { callApi, loading } = useApi();

  const listClassSessions = useCallback(
    async () => {
      return await callApi(
        () => listClassSessionsAPI()
      );
    },
    [callApi] // This dependency ensures listClassSessions remains stable if callApi does
  );

  return { listClassSessions, loading };
};
