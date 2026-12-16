import React, { useEffect, useState, useCallback } from 'react';

import {
  Typography,
  Box,
  Button,
  Divider,
  LinearProgress,
  CircularProgress,
} from '@mui/material';
import { useRouter } from 'next/router';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@mui/material/styles';

import SiteTitle from './common/SiteTitle';

import Survey from '~/components/Survey';
import { useAuth } from '~/contexts/AuthContext';
import { useSession } from '~/contexts/SessionContext';
import { useGetUserScores } from '~/hooks/useGetUserScores';
import { useListExercises } from '~/hooks/useListExercises';
import { useSurvey } from '~/hooks/useSurvey';
import { Exercise } from '~/interfaces/ExerciseInterfaces';
import { EXERCISE_EMOJIS, EXERCISE_TYPES_ARRAY } from '~/utils/constants';
import { TrialStatusBanner } from './common/TrialStatusBanner';

const StudentSessionDashboard: React.FC = () => {
  const { t } = useTranslation();
  const router = useRouter();
  const { sessionId } = router.query;
  const theme = useTheme();
  const { surveyCompleted, setSurveyCompleted, isAuthenticated, user } =
    useAuth();

  const [exercises, setExercises] = useState<Exercise[]>([]);
  const { listExercises, loading: exercisesLoading } = useListExercises();
  const { checkSurveyCompletion } = useSurvey();
  const [stableSessionId, setStableSessionId] = useState<string | null>(null);
  const { currentExercise, fetchCurrentExercise, currentClassSession } =
    useSession();
  const { getUserScores, loading: scoresLoading } = useGetUserScores();
  const [userScores, setUserScores] = useState<Record<string, number | null>>(
    {}
  );
  const [hasCheckedSurvey, setHasCheckedSurvey] = useState<boolean>(false);

  const currentLevel =
    EXERCISE_TYPES_ARRAY.findIndex(
      (exercise) => exercise.id === currentExercise
    ) + 1;
  // Fetch current exercise
  useEffect(() => {
    fetchCurrentExercise();
  }, [fetchCurrentExercise]);

  // Ensure sessionId is stable
  useEffect(() => {
    if (sessionId) {
      setStableSessionId(Array.isArray(sessionId) ? sessionId[0] : sessionId);
    }
  }, [sessionId]);

  // Check survey completion status with enhanced safeguards
  useEffect(() => {
    if (!hasCheckedSurvey && isAuthenticated) {
      const checkIfSurveyComplete = async () => {
        try {
          // First, try to read from localStorage
          const storedStatus = localStorage.getItem('surveyCompleted');

          // If stored status exists and is valid, use it
          if (storedStatus === 'true') {
            setSurveyCompleted(true);
            setHasCheckedSurvey(true);
            return;
          } else if (storedStatus === 'false' && user) {
            // Double-check with API only if we have user data and stored status is false
            // (This ensures we don't show survey if it's already completed)
            const { has_survey_response } = await checkSurveyCompletion();
            setSurveyCompleted(has_survey_response);

            // Update localStorage with the latest info
            localStorage.setItem(
              'surveyCompleted',
              has_survey_response ? 'true' : 'false'
            );

            // Use session storage as backup
            sessionStorage.setItem(
              'surveyCompleted',
              has_survey_response ? 'true' : 'false'
            );
          } else {
            // No valid stored status or no user - query API
            const { has_survey_response } = await checkSurveyCompletion();
            setSurveyCompleted(has_survey_response);

            // Store in both localStorage and sessionStorage
            localStorage.setItem(
              'surveyCompleted',
              has_survey_response ? 'true' : 'false'
            );
            sessionStorage.setItem(
              'surveyCompleted',
              has_survey_response ? 'true' : 'false'
            );
          }
        } catch (error) {
          console.error('Error checking survey completion status:', error);

          // Fallback to checking session storage if localStorage failed
          const sessionStorageStatus =
            sessionStorage.getItem('surveyCompleted');
          if (sessionStorageStatus === 'true') {
            setSurveyCompleted(true);
          }
        } finally {
          setHasCheckedSurvey(true);
        }
      };

      checkIfSurveyComplete();
    }
  }, [
    isAuthenticated,
    hasCheckedSurvey,
    setSurveyCompleted,
    checkSurveyCompletion,
    user,
  ]);

  // Mark survey as completed when it's finished
  const handleSurveyCompleted = useCallback(() => {
    setSurveyCompleted(true);
    // Store in both localStorage and sessionStorage for redundancy
    localStorage.setItem('surveyCompleted', 'true');
    sessionStorage.setItem('surveyCompleted', 'true');

    // Also set a cookie as an additional fallback (will work even if localStorage fails)
    document.cookie = 'surveyCompleted=true; path=/; max-age=7200';
  }, [setSurveyCompleted]);

  const fetchExercises = useCallback(async () => {

    if (!stableSessionId) return;

    try {
      const data = await listExercises({ studentSessionId: stableSessionId });
      if (data?.length) {
        setExercises(data);
      }
    } catch (error) {
      console.error('Error fetching exercises:', error);
    }
  }, [stableSessionId, listExercises]);

  const fetchUserScores = useCallback(async () => {
    if (!currentClassSession) {
      return;
    }
    const scores = await getUserScores({
      classSessionId: currentClassSession,
    });
    if (scores) {
      setUserScores(scores);
    }
  }, [getUserScores, currentClassSession]);

  useEffect(() => {
    if (surveyCompleted && stableSessionId) {
      fetchExercises();
    }
  }, [surveyCompleted, stableSessionId, fetchExercises]);

  // Fetch user scores when survey is completed and currentClassSession is available
  useEffect(() => {
    if (surveyCompleted && currentClassSession) {
      fetchUserScores();
    }
  }, [surveyCompleted, currentClassSession, fetchUserScores]);

  if (surveyCompleted === null || scoresLoading) {
    // Loader while checking survey completion or fetching scores
    return (
      <Box
        display='flex'
        justifyContent='center'
        alignItems='center'
        height='100vh'
      >
        <CircularProgress />
      </Box>
    );
  }

  if (surveyCompleted === false) {
    return (
      <Box sx={{ maxWidth: 800, margin: '0 auto', padding: 3 }}>
        <Survey setSurveyCompleted={handleSurveyCompleted} />
      </Box>
    );
  }

  if (exercisesLoading && exercises.length === 0) {
    return (
      <Box
        display='flex'
        justifyContent='center'
        alignItems='center'
        height='100vh'
      >
        <CircularProgress />
      </Box>
    );
  }

  if (!exercisesLoading && exercises.length === 0) {
    return (
      <Box
        display='flex'
        justifyContent='center'
        alignItems='center'
        height='100vh'
        textAlign='center'
      >
        <Typography variant='h6' color='error'>
          {t('student_session_dashboard.no_exercises_message')}
        </Typography>
      </Box>
    );
  }

  return (
    <Box
      sx={{
        maxWidth: theme.additions.layout.formMaxWidth,
        margin: '0 auto',
        textAlign: 'center',
        padding: 3,
        backgroundColor: 'background.default',
      }}
    >
      <TrialStatusBanner
        is_trial_instructor={user?.is_trial_instructor || false}
        is_trial_student={user?.is_trial_student || false}
      />

      {/* Title */}
      <SiteTitle />

      <Divider sx={{ my: 6 }} />
      {/* Button to refetch exercises */}
      <Box sx={{ mt: 4, mb: 2, textAlign: 'center' }}>
        <Button
          variant='contained'
          color='primary'
          onClick={() => {
            fetchCurrentExercise();
          }}
          disabled={!stableSessionId} // Disable if no session ID is available
          sx={{
            minWidth: theme.additions.layout.buttonMinWidth,
          }}
        >
          🔄 {t('student_session_dashboard.sync_button')}
        </Button>
        <Typography variant='body2' sx={{ mt: 2, color: 'text.secondary' }}>
          {t('student_session_dashboard.sync_button_instruction')}
        </Typography>
      </Box>
      <Divider sx={{ my: 6 }} />
      {/* Exercises */}
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' }, // 1 column on XS and 3 columns on MD and larger
          gap: 4,
          rowGap: 6,
        }}
      >
        {exercises.map((exercise, index) => {
          const userScore = userScores[exercise.exercise_type];
          const isCurrentLevel = index + 1 === currentLevel;

          return (
            <Box
              key={exercise.id}
              sx={{
                padding: 3,
                backgroundColor: 'background.paper',
                borderRadius: 2,
                border: '1px solid',
                borderColor: 'divider',
                textAlign: 'center',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                height: '100%',
                // Responsive width for mobile
                width: { xs: '100%', sm: 'auto' }, // Full width on mobile, auto on larger screens
                mb: { xs: 2, sm: 0 }, // Add margin-bottom on mobile
              }}
            >
              <Typography
                variant='h6'
                sx={{ color: 'text.primary', fontWeight: 'bold' }}
              >
                {t(`exercise_title.${exercise.exercise_type}`)}
              </Typography>
              <Typography
                variant='h3'
                component='div'
                sx={{ color: 'secondary.main' }}
              >
                {EXERCISE_EMOJIS[exercise.exercise_type]}
              </Typography>
              <Typography
                variant='body2'
                sx={{
                  mt: 2,
                  mb: 4,
                  color: userScore !== null ? 'success.main' : 'text.secondary',
                }}
              >
                {userScore !== null
                  ? `${t('student_session_dashboard.your_score')}: ${userScore}`
                  : t(`exercise_description.${exercise.exercise_type}`)}
              </Typography>
              <Button
                variant='contained'
                color='primary'
                fullWidth
                onClick={() => router.push(`/exercise/${exercise.id}`)}
                disabled={!isCurrentLevel}
              >
                {t('student_session_dashboard.start_button')}
              </Button>
            </Box>
          );
        })}
      </Box>

      {/* Feedback Button */}
      <Box sx={{ mt: 6, textAlign: 'center' }}>
        <Button
          variant='outlined'
          color='primary'
          fullWidth
          sx={{
            padding: 2,
            fontWeight: 'bold',
            textTransform: 'uppercase',
          }}
          onClick={() => router.push('/student/feedback')}
          disabled={currentExercise !== 'feedback'}
        >
          {t('student_session_dashboard.feedback_button')}
        </Button>
      </Box>

      {/* Progress */}
      {currentLevel > 0 && (
        <Box mt={6}>
          <Typography
            variant='body1'
            gutterBottom
            sx={{ color: 'text.primary', fontWeight: 'bold' }}
          >
            {t('student_session_dashboard.level', {
              levelNumber: currentLevel,
            })}
          </Typography>
          <LinearProgress
            variant='determinate'
            value={(currentLevel / exercises.length) * 100}
            sx={{
              height: 10,
              borderRadius: 5,
              bgcolor: 'disabled.main',
              '& .MuiLinearProgress-bar': {
                borderRadius: 5,
                backgroundColor: 'secondary.main',
              },
            }}
          />
        </Box>
      )}
    </Box>
  );
};

export default StudentSessionDashboard;
