import React from 'react';
import { useRouter } from 'next/router';
import Login from '~/components/common/Login';
import { ROLES } from '~/utils/constants';

const InstructorLoginWithUsername = () => {
  const router = useRouter();
  const { username } = router.query;

  return <Login role={ROLES.INSTRUCTOR} prefillEmail={username as string} />;
};

export default InstructorLoginWithUsername;
