import React, { useState, useEffect } from 'react';

import {
  Box,
  Button,
  Typography,
  CircularProgress,
  Divider,
  List,
  Card,
  CardContent,
  CardActions,
  Pagination,
} from '@mui/material';
import { useRouter } from 'next/router';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@mui/material/styles';

import { useAuth } from '~/contexts/AuthContext';
import { useNotification } from '~/contexts/NotificationContext';
import { useInstructorClassSession } from '~/hooks/useInstructorClassSession';
import { useListClassSessions } from '~/hooks/useListClassSessions';
import { ERROR, ROLES } from '~/utils/constants';
import { TrialStatusBanner } from './common/TrialStatusBanner';
import IndividualLeaderboard from './common/IndividualLeaderboard';
import LLMLeaderboard from './common/LLMLeaderboard';

const InstructorDashboard: React.FC = () => {
  const router = useRouter();
  const theme = useTheme();

  const { t } = useTranslation();
  const { user, isAuthenticated } = useAuth();
  const { notify } = useNotification();
  const { createClassSession, loading: createLoading } =
    useInstructorClassSession();
  const { listClassSessions, loading: listLoading } = useListClassSessions();
  const [sessions, setSessions] = useState<any[]>([]);
  const [page, setPage] = useState(1);
  const itemsPerPage = 5;

  useEffect(() => {
    const fetchSessions = async () => {
      if (!isAuthenticated) {
        return;
      }

      if (user?.role !== ROLES.INSTRUCTOR) {
        notify(t('instructor_dashboard.role_error_message'), 'error');
        return;
      }

      try {
        const response = await listClassSessions();
        if (response) {
          const sortedSessions = response.class_sessions.sort(
            (
              a: { created_at: string | number | Date },
              b: { created_at: string | number | Date }
            ) =>
              new Date(b.created_at).getTime() -
              new Date(a.created_at).getTime()
          );
          setSessions(sortedSessions);
        }
      } catch (error) {
        console.error('Error fetching class sessions:', error);
        notify(t('instructor_dashboard.error_fetching_sessions'), 'error');
      }
    };

    fetchSessions();
  }, [user?.role, t, listClassSessions, notify]);

  const createSession = async () => {
    if (user?.role !== ROLES.INSTRUCTOR) {
      notify(t('instructor_dashboard.role_error_message'), ERROR);
      return;
    }

    const response = await createClassSession();

    if (response) {
      router.push(`/instructor/class/${response.invite_code}`);
    }
  };

  const handleViewSession = (session: any) => {
    router.push(`/instructor/class/${session.invite_code}`);
  };

  const handleChangePage = (
    event: React.ChangeEvent<unknown>,
    value: number
  ) => {
    setPage(value);
  };

  const paginatedSessions = sessions.slice(
    (page - 1) * itemsPerPage,
    page * itemsPerPage
  );

  return (
    <Box
      sx={{
        p: 3,
        maxWidth: 800,
        margin: '0 auto',
        textAlign: 'center',
        backgroundColor: 'background.default',
      }}
    >
      <TrialStatusBanner
        is_trial_instructor={user?.is_trial_instructor || false}
        is_trial_student={false}
      />
      {/* Title */}
      <Typography
        variant='h4'
        gutterBottom
        sx={{
          color: 'primary.main',
          fontWeight: 'bold',
        }}
      >
        {t('instructor_dashboard.heading')}
      </Typography>

      <Divider sx={{ my: 6 }} />

      {/* List of Class Sessions */}
      <Typography
        variant='h5'
        gutterBottom
        sx={{
          color: 'text.primary',
          fontWeight: 'bold',
          textAlign: 'left',
        }}
      >
        {t('instructor_dashboard.class_sessions')}
      </Typography>

      {listLoading ? (
        <Box
          sx={{
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            minHeight: '30vh',
          }}
        >
          <CircularProgress />
        </Box>
      ) : paginatedSessions.length > 0 ? (
        <List sx={{ p: 0 }}>
          {paginatedSessions.map((session) => (
            <Card
              key={session.id}
              variant='outlined'
              sx={{
                mb: 3,
                p: 2,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexDirection: { xs: 'column', sm: 'row' },
              }}
            >
              <CardContent
                sx={{
                  flex: 1,
                  textAlign: 'left',
                  paddingBottom: { xs: 2, sm: 0 },
                }}
              >
                <Typography
                  variant='h6'
                  sx={{ color: 'text.primary', fontWeight: 'bold' }}
                >
                  {t('instructor_dashboard.invite_code')}: {session.invite_code}
                </Typography>
                <Typography
                  variant='body2'
                  sx={{ color: 'text.secondary', mt: 1 }}
                >
                  {t('instructor_dashboard.started_at')}:{' '}
                  {new Date(session.created_at).toLocaleDateString()} •{' '}
                  {t('instructor_dashboard.student_count')}:{' '}
                  {session.student_sessions_count}
                </Typography>
              </CardContent>
              <CardActions
                sx={{
                  flexShrink: 0,
                  marginLeft: { sm: 3 },
                  justifyContent: { xs: 'center', sm: 'flex-end' },
                }}
              >
                <Button
                  variant='outlined'
                  color='primary'
                  onClick={() => handleViewSession(session)}
                >
                  {t('instructor_dashboard.view_session')}
                </Button>
              </CardActions>
            </Card>
          ))}
        </List>
      ) : (
        <Typography variant='body1' sx={{ mt: 3, color: 'text.secondary' }}>
          {t('instructor_dashboard.no_sessions')}
        </Typography>
      )}

      <Divider sx={{ my: 6 }} />

      {/* Pagination */}
      {sessions.length > itemsPerPage && (
        <Box sx={{ display: 'flex', justifyContent: 'center', mt: 3 }}>
          <Pagination
            count={Math.ceil(sessions.length / itemsPerPage)}
            page={page}
            onChange={handleChangePage}
            color='primary'
          />
        </Box>
      )}

      {/* Button Section */}
      <Box sx={{ mt: 6 }}>
        <Button
          variant='contained'
          color='primary'
          onClick={createSession}
          disabled={createLoading}
          size='large'
          sx={{
            padding: '12px 24px',
            fontWeight: 'bold',
          }}
        >
          {createLoading ? (
            <CircularProgress size={24} color='inherit' />
          ) : (
            t('instructor_dashboard.start_new_class_session')
          )}
        </Button>
      </Box>
      <Divider sx={{ my: 6 }} />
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

export default InstructorDashboard;
