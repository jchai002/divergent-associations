import React, { useEffect } from 'react';

import Box from '@mui/material/Box';
import CircularProgress from '@mui/material/CircularProgress';

import { useRouter } from 'next/router';

import { useAuth } from '~/contexts/AuthContext';
import { useTranslation } from 'react-i18next';
import { ROLES } from '~/utils/constants';
import { Button, Typography } from '@mui/material';
import { useTheme } from '@mui/material/styles';

const rolePathMapping = {
  [ROLES.STUDENT]: '/student',
  [ROLES.INSTRUCTOR]: '/instructor',
};

const AuthGuard: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, loading, user, logout } = useAuth();
  const router = useRouter();
  const { t } = useTranslation();
  const theme = useTheme();

  const publicRoutes = [
    '/student/login', // Student login
    '/instructor/login', // Instructor login
    '/', // Homepage
    '/user', // User forgot password flow
  ];

  const studentRoutes = ['/student', 'exercise'];

  const instructorRoutes = ['/instructor'];

  // Check if the current route is a public route
  const isPublicRoute =
    publicRoutes.some((route) => router.pathname.startsWith(route)) ||
    (router.pathname.startsWith('/student') && router.query.inviteCode);

  // Check if the current route is specific to students
  const isStudentRoute = studentRoutes.some((route) =>
    router.pathname.startsWith(route)
  );

  // Check if the current route is specific to instructors
  const isInstructorRoute = instructorRoutes.some((route) =>
    router.pathname.startsWith(route)
  );

  if (loading) {
    return (
      <Box
        display='flex'
        justifyContent='center'
        alignItems='center'
        minHeight='100vh'
      >
        <CircularProgress />
      </Box>
    );
  }

  // Handle public access
  if (isPublicRoute) {
    return <>{children}</>;
  }

  // Handle role-specific access
  if (
    user &&
    ((user.role === ROLES.STUDENT && isStudentRoute) ||
      (user.role === ROLES.INSTRUCTOR && isInstructorRoute))
  ) {
    return <>{children}</>;
  }

  // Redirect non-authenticated users to login
  if (!isAuthenticated) {
    return (
      <Box
        display='flex'
        flexDirection='column'
        alignItems='center'
        justifyContent='center'
        minHeight='100vh'
      >
        <Button
          variant='contained'
          color='primary'
          onClick={() => router.push('/')}
          sx={{ mt: 2 }}
        >
          {t('auth.please_login')}
        </Button>
      </Box>
    );
  }

  // Display error for incorrect role access
  return (
    <Box
      display='flex'
      flexDirection='column'
      alignItems='center'
      justifyContent='center'
      minHeight='100vh'
    >
      <Typography variant='h6' sx={{ mb: 2, textAlign: 'center' }}>
        {t('auth.incorrect_role', {
          expectedRole: user?.role === ROLES.STUDENT ? 'Student' : 'Instructor',
          userRole: user?.role,
        })}
      </Typography>

      <Button
        variant='contained'
        color='primary'
        onClick={() =>
          router.push(user?.role ? rolePathMapping[user.role] : '/')
        }
        sx={{ my: 4, minWidth: theme.additions.layout.buttonMinWidth }}
      >
        {t('auth.correct_landing')}
      </Button>
      <Button
        variant='outlined'
        color='primary'
        onClick={logout}
        size='small'
        sx={{
          minWidth: theme.additions.layout.buttonMinWidth,
        }}
      >
        {t('layout.logout')}
      </Button>
    </Box>
  );
};

export default AuthGuard;
