import React from 'react';
import {
  Box,
  Typography,
  Divider,
  List,
  Card,
  CardContent,
  CardActions,
  Button,
} from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@mui/material/styles';
import { useAuth } from '~/contexts/AuthContext';
import { TrialStatusBanner } from './common/TrialStatusBanner';
import IndividualLeaderboard from './common/IndividualLeaderboard';
import LLMLeaderboard from './common/LLMLeaderboard';

interface StudentDashboardProps {
  sessions: {
    student_session: {
      id: string;
      created_at: string;
    };
    class_session: {
      id: string;
      instructor_name: string;
      invite_code: string;
    };
  }[];
  onSessionClick: (session: {
    studentSessionId: string;
    classSessionId: string;
  }) => void;
}

const StudentDashboard: React.FC<StudentDashboardProps> = ({
  sessions,
  onSessionClick,
}) => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const theme = useTheme();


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
        is_trial_instructor={false}
        is_trial_student={user?.is_trial_student || false}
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
        {t('student_dashboard.heading')}
      </Typography>

      <Divider sx={{ my: 6 }} />

      {/* List of Student Sessions */}
      <Typography
        variant='h5'
        gutterBottom
        sx={{
          color: 'text.primary',
          fontWeight: 'bold',
          textAlign: 'left',
        }}
      >
        {t('student_dashboard.your_sessions')}
      </Typography>

      {sessions.length > 0 ? (
        <List sx={{ p: 0 }}>
          {sessions.map((session) => (
            <Card
              key={session.student_session.id}
              variant='outlined'
              sx={{
                mb: 3,
                p: 2,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexDirection: { xs: 'column', sm: 'row' }, // Column for small screens, row for larger screens
              }}
            >
              <CardContent
                sx={{
                  flex: 1,
                  textAlign: 'left',
                  paddingBottom: { xs: 2, sm: 0 }, // Add spacing below content on small screens
                }}
              >
                <Typography
                  variant='h6'
                  sx={{ color: 'text.primary', fontWeight: 'bold' }}
                >
                  {t('student_dashboard.session_id')}:{' '}
                  {session.student_session.id}
                </Typography>
                <Typography
                  variant='h6'
                  sx={{ color: 'text.primary', fontWeight: 'bold' }}
                >
                  {t('student_dashboard.invite_code')}:{' '}
                  {session.class_session.invite_code}
                </Typography>
                <Typography
                  variant='body2'
                  sx={{ color: 'text.secondary', mt: 1 }}
                >
                  {t('student_dashboard.started_at')}:{' '}
                  {new Date(
                    session.student_session.created_at
                  ).toLocaleDateString()}{' '}
                  • {t('student_dashboard.instructor')}:{' '}
                  {session.class_session.instructor_name}
                </Typography>
              </CardContent>
              <CardActions
                sx={{
                  flexShrink: 0, // Prevents button from growing
                  marginLeft: { sm: 3 }, // Add spacing on the left for larger screens
                  justifyContent: { xs: 'center', sm: 'flex-end' }, // Center on small screens, align right on larger
                }}
              >
                <Button
                  variant='outlined'
                  color='primary'
                  onClick={() =>
                    onSessionClick({
                      studentSessionId: session.student_session.id,
                      classSessionId: session.class_session.id,
                    })
                  }
                >
                  {t('student_dashboard.view_session')}
                </Button>
              </CardActions>
            </Card>
          ))}
        </List>
      ) : (
        <Typography variant='body1' sx={{ mt: 3, color: 'text.secondary' }}>
          {t('student_dashboard.no_sessions')}
        </Typography>
      )}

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

export default StudentDashboard;
