import { useCallback } from 'react';
import { useApi } from './useApi';
import { forgotPasswordAPI, resetPasswordAPI } from '~/utils/api';

export const usePassword = () => {
  const { callApi, loading } = useApi();

  const forgotPassword = useCallback(
    async (email: string) => {
      return await callApi(
        () => forgotPasswordAPI({ email }),
        'Password reset email sent successfully'
      );
    },
    [callApi]
  );

  const resetPassword = useCallback(
    async (uidb64: string, token: string, newPassword: string) => {
      return await callApi(
        () => resetPasswordAPI({ uidb64, token, newPassword }),
        'Password has been reset successfully'
      );
    },
    [callApi]
  );

  return { forgotPassword, resetPassword, loading };
};
