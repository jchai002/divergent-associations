import React, { useEffect, useState, useRef } from 'react';

import { Box, CircularProgress, Typography, Divider } from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { useRouter } from 'next/router';
import { useTranslation } from 'react-i18next';

import AIExercise from '~/components/exercises/AIExercise';
import AugmentedPairExercise from '~/components/exercises/AugmentedPairExercise';
import AugmentedTeamExercise from '~/components/exercises/AugmentedTeamExercise';
import CoachedAIExercise from '~/components/exercises/CoachedAIExercise';
import IndividualExercise from '~/components/exercises/IndividualExercise';
import ResultCharts from '~/components/exercises/shared/ResultCharts';
import TeamExercise from '~/components/exercises/TeamExercise';
import { useGetExerciseDetail } from '~/hooks/useGetExerciseDetail';
import { EXERCISE_TYPES } from '~/utils/constants';

// Simple exercise detail cache to prevent duplicate API calls
const exerciseCache: {
  [key: string]: {
    timestamp: number;
    data?: any;
  };
} = {};

// Cache timeout - how long to consider previous data valid (in milliseconds)
const CACHE_TIMEOUT = 5000;

const ExercisePage: React.FC = () => {
  const router = useRouter();
  const { id } = router.query;
  const [exerciseDetail, setExerciseDetail] = useState<any | null>(null);
  const { getExerciseDetail, loading } = useGetExerciseDetail();
  const { t } = useTranslation();
  const theme = useTheme();

  // Add a ref to track if we've already fetched the exercise detail
  const detailFetchedRef = useRef<boolean>(false);

  useEffect(() => {
    // Skip if we've already fetched or if id is not available
    if (detailFetchedRef.current || !id || typeof id !== 'string') return;

    const fetchExerciseDetail = async () => {
      // Check if we have recent data in the cache
      const now = Date.now();
      if (
        exerciseCache[id] &&
        now - exerciseCache[id].timestamp < CACHE_TIMEOUT &&
        exerciseCache[id].data
      ) {
        // Use the cached data if it's recent enough
        setExerciseDetail(exerciseCache[id].data);
        detailFetchedRef.current = true;
        return;
      }

      const detail = await getExerciseDetail({ exerciseId: id });
      if (detail) {
        // Cache the exercise detail
        exerciseCache[id] = {
          timestamp: now,
          data: detail,
        };

        setExerciseDetail(detail);
        detailFetchedRef.current = true; // Mark as fetched
      }
    };

    fetchExerciseDetail();
  }, [id, getExerciseDetail]);

  // Render a loading spinner while loading or if no ID is present
  if (loading || !exerciseDetail || typeof id !== 'string') {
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

  const { exercise_type: exerciseType, score, matrix, words } = exerciseDetail;
  const parsedMatrix = typeof matrix === 'string' ? JSON.parse(matrix) : matrix;

  // If a score exists, render the result chart
  if (score !== null && matrix.length > 0) {
    return (
      <Box
        sx={{
          maxWidth: theme.additions.layout.formMaxWidth,
          mx: 'auto',
          p: 3,
        }}
      >
        {/* Title */}
        <Typography
          variant='h4'
          align='center'
          gutterBottom
          sx={{ color: 'primary.main', fontWeight: 'bold' }}
        >
          {t(`${exerciseType}_exercise.title`)}
        </Typography>

        {/* Subtitle */}
        <Typography
          variant='body2'
          sx={{ textAlign: 'center', color: 'text.secondary', mb: 3 }}
        >
          {t('exercise.result_description')}
        </Typography>

        <Divider sx={{ mb: 6 }} />

        {/* Result Chart */}
        <ResultCharts exerciseId={id} />
      </Box>
    );
  }

  return (
    <Box>
      {(() => {
        switch (exerciseType) {
        case EXERCISE_TYPES.INDIVIDUAL:
          return <IndividualExercise id={id} />;
        case EXERCISE_TYPES.AI:
          return <AIExercise id={id} />;
        case EXERCISE_TYPES.COACHED_AI:
          return <CoachedAIExercise id={id} />;
        case EXERCISE_TYPES.TEAM:
          return <TeamExercise id={id} />;
        case EXERCISE_TYPES.AUGMENTED_PAIR:
          return <AugmentedPairExercise id={id} />;
        case EXERCISE_TYPES.AUGMENTED_TEAM:
          return <AugmentedTeamExercise id={id} />;
        default:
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
      })()}
    </Box>
  );
};

export default ExercisePage;
