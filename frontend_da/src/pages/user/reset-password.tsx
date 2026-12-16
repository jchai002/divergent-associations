// pages/user/reset-password.tsx
import React from 'react';
import { useRouter } from 'next/router';
import ResetPassword from '~/components/common/ResetPassword';

const ResetPasswordPage: React.FC = () => {
  const router = useRouter();
  const { uidb64, token } = router.query;

  return <ResetPassword uidb64={uidb64 as string} token={token as string} />;
};

export default ResetPasswordPage;
