import React, { useEffect, useState } from 'react';

import {
  Box,
  Typography,
  Button,
  Paper,
  Card,
  Divider,
  CircularProgress,
} from '@mui/material';
import { useRouter } from 'next/router';
import { useTranslation } from 'react-i18next';
import QRcode from 'react-qr-code';
// import ReactDOM from 'react-dom';
import { useTheme } from '@mui/material/styles';

import LinkSharer from '~/components/common/LinkSharer';
import InstructorBoxCurveCharts from '~/components/InstructorBoxCurveCharts';
import config from '~/config';
import { useSession } from '~/contexts/SessionContext';
import { useInstructorClassSession } from '~/hooks/useInstructorClassSession';
import { EXERCISE_EMOJIS } from '~/utils/constants';
import { TrialStatusBanner } from '~/components/common/TrialStatusBanner';
import { useAuth } from '~/contexts/AuthContext';

// New constant for the "feedback" exercise type
const FEEDBACK_EXERCISE_TYPE = 'feedback';

const InviteCodePage = () => {
  const { user } = useAuth();
  const { t } = useTranslation();
  const theme = useTheme();
  const router = useRouter();
  const { inviteCode } = router.query;
  const { getInstructorClassSession } = useInstructorClassSession();

  const { currentExercise, setActiveExercise, loading, fetchCurrentExercise } =
    useSession();

  const [classSession, setClassSession] = useState<any>(null);

  useEffect(() => {
    const fetchClassSession = async () => {
      const response = await getInstructorClassSession({
        inviteCode: typeof inviteCode === 'string' ? inviteCode : '',
      });

      if (response) {
        setClassSession(response.class_session);
      }
    };

    fetchClassSession(); // Call the async function
  }, [inviteCode, getInstructorClassSession]); // Add dependencies

  useEffect(() => {
    if (inviteCode && typeof inviteCode === 'string') {
      fetchCurrentExercise({ inviteCode });
    }
  }, [inviteCode, fetchCurrentExercise]);

  const handleExerciseClick = async (exerciseType: string | null) => {
    if (!inviteCode || typeof inviteCode !== 'string') return;

    try {
      await setActiveExercise({
        inviteCode,
        activeExercise: exerciseType,
      });
    } catch (error) {
      console.error('Error setting active exercise:', error);
    }
  };

  if (!classSession) {
    return (
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          minHeight: '50vh',
        }}
      >
        <CircularProgress />
      </Box>
    );
  }

  const {
    created_at: dateStarted,
    student_sessions_count: studentCount,
    id: classSessionId,
  } = classSession;

  // Construct the full student join URL
  const studentJoinURL = `${config.NEXT_PUBLIC_BASE_URL}/student?inviteCode=${inviteCode}`;

  return (
    <Card
      sx={{
        p: 4,
        mt: 6,
        mx: 'auto',
        maxWidth: theme.additions.layout.formMaxWidth,
      }}
    >
      <TrialStatusBanner
        is_trial_instructor={user?.is_trial_instructor || false}
        is_trial_student={false}
      />
      <Box sx={{ textAlign: 'center', p: 3 }}>
        {/* Additional Info: Date Started & Student Count */}
        <Box
          sx={{
            display: 'flex',
            justifyContent: 'space-between',
            gap: 6,
            mb: 4,
          }}
        >
          <Box>
            <Typography
              variant='body1'
              sx={{ fontWeight: 'bold', color: 'text.primary' }}
            >
              {t('invite_code_page.date_started')}
            </Typography>
            <Typography variant='body2' sx={{ color: 'text.secondary' }}>
              {new Date(dateStarted).toLocaleDateString()}
            </Typography>
          </Box>

          <Box>
            <Typography
              variant='body1'
              sx={{ fontWeight: 'bold', color: 'text.primary' }}
            >
              {t('invite_code_page.student_count')}
            </Typography>
            <Typography variant='body2' sx={{ color: 'text.secondary' }}>
              {studentCount}
            </Typography>
          </Box>
        </Box>

        {/* Invite Code Section */}
        <Typography variant='body1' sx={{ mb: 3 }}>
          {t('invite_code_page.share_link_message')}
        </Typography>

        {inviteCode && (
          <>
            <Paper
              elevation={3}
              sx={{
                padding: 2,
                backgroundColor: 'background.default',
                mb: 3,
              }}
            >
              <Typography variant='h6' component='p'>
                {t('invite_code_page.invite_code')}:{' '}
                <strong>{inviteCode}</strong>
              </Typography>
            </Paper>

            <Box display='flex' justifyContent='center' mb={4}>
              <LinkSharer link={studentJoinURL} />
            </Box>

            <Box display='flex' justifyContent='center' mb={4}>
              {/* <LinkSharer link={studentJoinURL} /> */}
              <QRcode value={studentJoinURL} />
            </Box>
          </>
        )}

        <Divider sx={{ mb: 6, mt: 6 }} />

        {/* Exercise Buttons */}
        <Typography variant='h6' sx={{ mb: 4 }}>
          {t('invite_code_page.exercises_heading')}
        </Typography>
        <Box display='flex' flexWrap='wrap' justifyContent='center'>
          {Object.entries(EXERCISE_EMOJIS).map(([exerciseType, emoji]) => (
            <Box key={exerciseType} width={{ xs: '100%', sm: '50%' }} p={1}>
              <Typography variant='h3' gutterBottom textAlign='center'>
                {emoji}
              </Typography>
              <Button
                fullWidth
                variant='contained'
                color='primary'
                onClick={() => handleExerciseClick(exerciseType)}
                disabled={currentExercise === exerciseType || loading}
                sx={{
                  textTransform: 'none',
                  fontWeight:
                    currentExercise === exerciseType ? 'bold' : 'normal',
                }}
              >
                {t(`exercise_title.${exerciseType}`)}
              </Button>
            </Box>
          ))}
        </Box>

        <Box width={{ xs: '100%' }} p={1} textAlign='center' sx={{ mt: 4 }}>
          <Typography variant='h3' gutterBottom>
            📝
          </Typography>
          <Button
            fullWidth
            variant='contained'
            color='success'
            onClick={() => handleExerciseClick(FEEDBACK_EXERCISE_TYPE)}
            disabled={currentExercise === FEEDBACK_EXERCISE_TYPE || loading}
            sx={{ textTransform: 'none', mb: 4 }}
          >
            {t('invite_code_page.feedback')}
          </Button>
          <Typography variant='h3' gutterBottom>
            🚫
          </Typography>
          <Button
            fullWidth
            variant='contained'
            color='secondary'
            onClick={() => handleExerciseClick(null)}
            disabled={loading || currentExercise === null}
          >
            {t('invite_code_page.disable_all')}
          </Button>
        </Box>

        <Divider sx={{ mb: 6, mt: 6 }} />

        <InstructorBoxCurveCharts classSessionId={classSessionId} />

        <Divider sx={{ mb: 6, mt: 6 }} />

        {/* Back to Dashboard Button */}
        <Button
          variant='outlined'
          color='primary'
          onClick={() => router.push('/instructor')}
          fullWidth
          sx={{
            maxWidth: 400,
            mx: 'auto',
            my: 4,
            textTransform: 'none',
          }}
        >
          {t('invite_code_page.back_to_dashboard')}
        </Button>
      </Box>
    </Card>
  );
};

export default InviteCodePage;
