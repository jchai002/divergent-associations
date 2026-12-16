import React, { useState, useEffect } from 'react';

import {
  ChevronLeft as ChevronLeftIcon,
  ChevronRight as ChevronRightIcon,
} from '@mui/icons-material';
import {
  Box,
  Typography,
  Drawer,
  Container,
  IconButton,
  useMediaQuery,
  Button,
  Snackbar,
  Alert,
} from '@mui/material';
import { useTheme } from '@mui/material/styles';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';

import Copyright from './Copyright';
import ExerciseStepper from './ExerciseStepper';
import LanguageToggle from './LanguageToggle';
import ThemeToggle from './ThemeToggle';


import { useAuth } from '~/contexts/AuthContext';
import { useNotification } from '~/contexts/NotificationContext';
import { useSession } from '~/contexts/SessionContext';
import { ROLES, EXERCISE_TYPES_ARRAY } from '~/utils/constants';

const GradientBar = styled(Box)`
  width: 100%;
  height: 4px;
  background: linear-gradient(
    to right,
    ${({ theme }) => theme.palette.primary.main},
    ${({ theme }) => theme.palette.secondary.main}
  );
  position: fixed;
  top: 0;
  left: 0;
  z-index: 1300;
`;

const StyledLink = styled(Link)`
  display: inline-flex;
  align-items: center;
  text-decoration: none; /* Removes underline */
  gap: 8px; /* Adjust spacing between image and text */
`;

const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const router = useRouter();
  const [open, setOpen] = useState(true);
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  // const isTabletOrDown = useMediaQuery(theme.breakpoints.down('md'));
  const isTabletOrDown = true;
  const { user, logout, isAuthenticated } = useAuth();
  const { notification, clearNotification } = useNotification();
  const { currentExercise, currentStudentSession, fetchCurrentExercise } =
    useSession();

  const drawerWidth = theme.additions.layout.sidebarMinWidth;
  const userName =
    isAuthenticated && user?.firstName && user?.lastName
      ? `${user?.firstName} ${user?.lastName}`
      : t('layout.welcome_guest');

  const currentStepIndex = EXERCISE_TYPES_ARRAY.findIndex(
    (exercise) => exercise.id === currentExercise
  );

  const handleDrawerToggle = () => {
    setOpen(!open);
  };

  // Update drawer state when screen size changes
  useEffect(() => {
    setOpen(!isTabletOrDown);
  }, [isTabletOrDown]);

  useEffect(() => {
    if (isAuthenticated && user?.role === ROLES.STUDENT) {
      fetchCurrentExercise();
    }
  }, [isAuthenticated, user, fetchCurrentExercise]);

  return (
    <Box
      display='flex'
      minHeight='100vh'
      bgcolor='background.default'
      color='text.primary'
    >
      {/* Drawer */}
      <Drawer
        variant={isTabletOrDown ? 'temporary' : 'persistent'}
        anchor='left'
        open={open}
        onClose={handleDrawerToggle}
        sx={{
          '& .MuiDrawer-paper': {
            width: drawerWidth,
            boxSizing: 'border-box',
            transition: theme.transitions.create(['width'], {
              easing: theme.transitions.easing.sharp,
              duration: theme.transitions.duration.enteringScreen,
            }),
          },
        }}
      >
        {/* Header */}
        <Box display='flex' alignItems='center' justifyContent='center' p={1}>
          {isTabletOrDown && (
            <IconButton
              onClick={handleDrawerToggle}
              color='inherit'
              sx={{
                marginTop: 2,
                borderRadius: '50%',
                border: '1px solid rgba(128, 128, 128, 0.5)',
                width: 36,
                height: 36,
              }}
            >
              <ChevronLeftIcon />
            </IconButton>
          )}
        </Box>

        {/* User Info */}
        <Box display='flex' flexDirection='column' alignItems='center' p={3}>
          {/* <Typography variant='h6' fontWeight='bold' mt={8} mb={3}>
            {t('layout.welcome')} {userName}
          </Typography> */}
          {isAuthenticated && (
            <>
              {user?.role === ROLES.STUDENT && currentStudentSession && (
                <Button
                  variant='contained'
                  color='primary'
                  fullWidth
                  onClick={() => {
                    router.push(`/student/${currentStudentSession}`);
                  }}
                  sx={{
                    maxWidth: '80%',
                    mb: 3,
                    textTransform: 'none',
                  }}
                >
                  {t('layout.go_to_exercise_list')}
                </Button>
              )}
              {user?.role === ROLES.INSTRUCTOR && user.studentSessionLimit && (
                <Button
                  variant='contained'
                  color='primary'
                  fullWidth
                  onClick={() => {
                    router.push('/instructor');
                  }}
                  sx={{
                    maxWidth: '80%',
                    mb: 3,
                    textTransform: 'none',
                  }}
                >
                  {t('layout.go_to_instructor_dashboard')}
                </Button>
              )}
            </>
          )}
        </Box>

        {/* Progress Bar */}
        {isAuthenticated && (
          <>
            <Box sx={{ p: 3, ml: 2 }}>
              <ExerciseStepper
                currentExercise={currentExercise}
                currentStepIndex={currentStepIndex}
              />
            </Box>
          </>
        )}

        <Box
          display='flex'
          flexDirection='column'
          alignItems='center'
          gap={3} // Spacing between elements
          p={3}
        >
          <LanguageToggle
            currentLanguage={i18n.language}
            onChange={(code) => {
              i18n.changeLanguage(code); // Switch the language using i18n
            }}
          />
          <ThemeToggle />
          <Button
            variant='outlined'
            color='primary'
            onClick={() => router.push('/')}
            size='small'
            sx={{
              textTransform: 'none',
              minWidth: theme.additions.layout.buttonMinWidth, // Ensure consistent width
            }}
          >
            {t('layout.go_to_home')}
          </Button>
          {isAuthenticated && (
            <Button
              variant='outlined'
              color='primary'
              onClick={logout}
              size='small'
              sx={{
                textTransform: 'none',
                minWidth: theme.additions.layout.buttonMinWidth, // Ensure consistent width
              }}
            >
              {t('layout.logout')}
            </Button>
          )}
          <Copyright />
        </Box>
      </Drawer>

      <GradientBar />
      {/* Main Content */}
      <Container
        maxWidth={false}
        sx={{
          flexGrow: 1,
          transition: theme.transitions.create(['margin'], {
            easing: theme.transitions.easing.sharp,
            duration: theme.transitions.duration.enteringScreen,
          }),
          marginLeft: open && !isTabletOrDown ? `${drawerWidth}px` : '0',
          paddingTop: theme.spacing(isTabletOrDown ? 2 : 8),
          paddingBottom: theme.spacing(isTabletOrDown ? 2 : 8),
        }}
      >
        {!open && (
          <IconButton
            color='inherit'
            aria-label='open drawer'
            onClick={handleDrawerToggle}
            sx={{
              position: isTabletOrDown ? 'fixed' : 'absolute',
              bottom: isTabletOrDown ? 16 : 'auto',
              left: 16,
              top: !isTabletOrDown ? 16 : 'auto',
              zIndex: 1301,
              backgroundColor: theme.palette.primary.main,
              color: theme.palette.background.default,
              boxShadow: theme.shadows[4],
              '&:hover': {
                backgroundColor: theme.palette.primary.dark,
              },
            }}
          >
            <ChevronRightIcon fontSize='small' />
          </IconButton>
        )}
        {children}
      </Container>

      {/* Snackbar for Notifications */}
      {notification && (
        <Snackbar
          open={!!notification}
          autoHideDuration={3000}
          onClose={clearNotification}
          anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
        >
          <Alert
            severity={notification.type}
            onClose={clearNotification}
            sx={{ width: '100%' }}
          >
            {notification.message}
          </Alert>
        </Snackbar>
      )}
    </Box>
  );
};

export default Layout;
