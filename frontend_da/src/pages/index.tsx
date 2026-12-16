import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import {
  Button,
  Box,
  Typography,
  Divider,
  CircularProgress,
} from '@mui/material';
import { Trans, useTranslation } from 'react-i18next';
import { useTheme } from '@mui/material/styles';
import { useAuth } from '~/contexts/AuthContext';
import { ROLES } from '~/utils/constants';
import SiteTitle from '~/components/common/SiteTitle';
import IndividualLeaderboard from '~/components/common/IndividualLeaderboard';
import LLMLeaderboard from '~/components/common/LLMLeaderboard';
const Home: React.FC = () => {
  const { t } = useTranslation();
  const theme = useTheme();
  const { user, isAuthenticated } = useAuth();
  const router = useRouter();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (isAuthenticated) {
      if (user?.role) {
        router.push(`/${user.role}`);
      } else {
        setLoading(false); // User is authenticated but has no role
      }
    } else {
      setLoading(false); // User is not authenticated
    }
  }, [isAuthenticated, user, router]);

  if (loading) {
    return (
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          height: '100vh',
          backgroundColor: 'background.default',
        }}
      >
        <CircularProgress />
      </Box>
    );
  }

  const getLink = (role: string) => {
    if (isAuthenticated && user) {
      return `/${role}`; // Redirect to role-specific dashboard if authenticated
    }
    return `/${role}/login`; // Go to role-specific login if not authenticated
  };

  return (
    <Box
      sx={{
        maxWidth: theme.additions.layout.formMaxWidth,
        width: '100%',
        margin: '0 auto',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        padding: theme.spacing(3),
        gap: theme.spacing(3),
      }}
    >
      {/* Title */}
      <SiteTitle />

      {/* Divider below title */}
      <Divider
        sx={{
          width: '100%',
          mt: theme.spacing(2),
          mb: theme.spacing(6),
        }}
      />

      <Box
        sx={{
          display: 'flex',
          flexDirection: { xs: 'column', sm: 'row' },
          gap: { xs: theme.spacing(2), sm: theme.spacing(32) },
          justifyContent: 'center',
          alignItems: { xs: 'stretch', sm: 'center' },
        }}
      >
        <Box textAlign='center'>
          <Link href={getLink(ROLES.STUDENT)} passHref>
            <Button
              variant='contained'
              color='primary'
              sx={{
                padding: theme.spacing(2),
                fontWeight: 'bold',
                width: {
                  xs: '100%',
                  sm: theme.additions.layout.buttonMinWidth,
                },
              }}
            >
              {t('login.student.title')}
            </Button>
          </Link>
          <Typography
            variant='body2'
            component='p'
            gutterBottom
            mt={6}
            maxWidth={220}
          >
            <Trans
              i18nKey={`login.${ROLES.STUDENT}.no_account`}
              components={{
                1: (
                  <a
                    href='https://new.negotiationexercises.com/'
                    style={{ color: 'inherit', textDecoration: 'underline' }}
                  />
                ),
              }}
            />
          </Typography>
        </Box>

        <Box textAlign='center'>
          <Link href={getLink(ROLES.INSTRUCTOR)} passHref>
            <Button
              variant='contained'
              color='secondary'
              sx={{
                padding: theme.spacing(2),
                fontWeight: 'bold',
                width: {
                  xs: '100%',
                  sm: theme.additions.layout.buttonMinWidth,
                },
              }}
            >
              {t('login.instructor.title')}
            </Button>
          </Link>
          <Typography
            variant='body2'
            component='p'
            gutterBottom
            mt={6}
            maxWidth={220}
          >
            <Trans
              i18nKey={`login.${ROLES.INSTRUCTOR}.no_account`}
              components={{
                1: (
                  <a
                    href='https://new.negotiationexercises.com/'
                    style={{ color: 'inherit', textDecoration: 'underline' }}
                  />
                ),
              }}
            />
          </Typography>
        </Box>
      </Box>
      <Box sx={{
          display: 'flex',
          flexDirection: { xs: 'column', sm: 'row' },
          gap: { xs: theme.spacing(5), sm: theme.spacing(4) },
          justifyContent: 'center',
          alignItems: { xs: 'stretch', sm: 'center' },
        }}>
        <IndividualLeaderboard />
        <LLMLeaderboard />
      </Box>
    </Box>
  );
};

export default Home;
