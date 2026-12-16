import React, { useState, useEffect, useRef } from 'react';

import {
  Paper,
  Box,
  Button,
  CircularProgress,
  Divider,
  Typography,
  useMediaQuery,
} from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { useTranslation } from 'react-i18next';

import BoxCurveChart from './BoxCurveChart';
import ScoreChart from './ScoreChart';

import { useSession } from '~/contexts/SessionContext';
import { useGetExerciseDetail } from '~/hooks/useGetExerciseDetail';
import { useGetScores } from '~/hooks/useGetScores';
import { ROLES } from '~/utils/constants';

interface Scores {
  [exerciseType: string]: {
    scores: number[];
    user_score?: number | null;
  };
}

interface ResultChartsProps {
  exerciseId: string;
}

// Simple request cache to prevent duplicate calls
const scoresCache: {
  [key: string]: {
    timestamp: number;
    data?: any;
  };
} = {};

// Cache timeout - how long to consider previous data valid (in milliseconds)
const CACHE_TIMEOUT = 3000;

const ResultCharts: React.FC<ResultChartsProps> = ({ exerciseId }) => {
  const theme = useTheme();
  const { t } = useTranslation();
  const { getExerciseDetail } = useGetExerciseDetail();
  const { getScores } = useGetScores();
  const { currentClassSession } = useSession();

  const [exerciseDetail, setExerciseDetail] = useState<any | null>(null);
  const [scores, setScores] = useState<Scores>({});
  const [viewGlobal, setViewGlobal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showScoreChart, setShowScoreChart] = useState(true);
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));

  // Add a ref to track if detail has been fetched
  const detailFetchedRef = useRef<boolean>(false);
  // Add a ref to track if scores have been fetched
  const scoresFetchedRef = useRef<boolean>(false);

  // Fetch exercise details
  useEffect(() => {
    // Skip if we've already fetched or if exerciseId is missing
    if (detailFetchedRef.current || !exerciseId) return;

    const fetchExerciseDetail = async () => {
      const detail = await getExerciseDetail({ exerciseId });
      if (detail) {
        setExerciseDetail(detail);
        detailFetchedRef.current = true; // Mark as fetched
      }
    };

    fetchExerciseDetail();
  }, [exerciseId, getExerciseDetail]);

  // Consolidated function to fetch scores
  const fetchScores = async (global: boolean) => {
    if (!currentClassSession) return;

    // Create a cache key based on the request parameters
    const cacheKey = `${global ? 'global' : 'class'}_${currentClassSession}`;
    const now = Date.now();

    // Check if we have recent data in the cache
    if (
      scoresCache[cacheKey] &&
      now - scoresCache[cacheKey].timestamp < CACHE_TIMEOUT &&
      scoresCache[cacheKey].data
    ) {
      // Use the cached data if it's recent enough
      setScores(scoresCache[cacheKey].data || {});
      setViewGlobal(global);
      scoresFetchedRef.current = true;
      return;
    }

    setLoading(true);
    try {
      const scoresData = await getScores({
        global,
        classSessionId: currentClassSession,
      });

      // Cache the scores data
      scoresCache[cacheKey] = {
        timestamp: now,
        data: scoresData,
      };

      setScores(scoresData || {});
      setViewGlobal(global);
      scoresFetchedRef.current = true; // Mark as fetched
    } catch (error) {
      console.error('Error fetching scores:', error);
    } finally {
      setLoading(false);
    }
  };

  // Fetch class scores only once on mount and when currentClassSession changes
  useEffect(() => {
    if (!currentClassSession || scoresFetchedRef.current) return;
    fetchScores(false); // Fetch class scores by default on mount
  }, [currentClassSession]); // Only re-run if currentClassSession changes

  const toggleViewMode = () => {
    fetchScores(!viewGlobal); // Toggle between global and class scores
  };

  if (!exerciseDetail) {
    return (
      <Box textAlign='center' py={4}>
        <CircularProgress />
      </Box>
    );
  }

  const {
    score,
    matrix,
    words,
    chosen_ai_inputs: chosenAiInputs,
  } = exerciseDetail;

  return (
    <Paper
      elevation={3}
      sx={{
        maxWidth: 900,
        mx: 'auto',
        p: 4,
        backgroundColor: theme.additions.chart.backgroundColor,
      }}
    >
      {loading && !Object.keys(scores).length ? (
        <Box textAlign='center' py={4}>
          <CircularProgress />
        </Box>
      ) : (
        <>
          {showScoreChart ? (
            <>
              <ScoreChart score={score} matrix={matrix} words={words} />

              <Divider sx={{ my: 4 }} />

              {/* Chosen AI Inputs */}
              {chosenAiInputs &&
                Object.values(chosenAiInputs).some((value) => value) && (
                <>
                  <Box>
                    <Typography
                      variant='h6'
                      gutterBottom
                      sx={{ fontWeight: 'bold', color: 'primary.main' }}
                    >
                      {t('result_chart.ai_inputs_title')}
                    </Typography>
                    {chosenAiInputs.chosen_model_name && (
                      <Typography
                        variant='body2'
                        sx={{ color: 'text.primary' }}
                      >
                        {t('result_chart.model_name')}:{' '}
                        <b>{chosenAiInputs.chosen_model_name}</b>
                      </Typography>
                    )}
                    {chosenAiInputs.chosen_prompt_name && (
                      <Typography
                        variant='body2'
                        sx={{ color: 'text.primary' }}
                      >
                        {t('result_chart.prompt_name')}:{' '}
                        <b>{chosenAiInputs.chosen_prompt_name}</b>
                      </Typography>
                    )}
                    {chosenAiInputs.chosen_prompt_task && (
                      <Typography
                        variant='body2'
                        sx={{ color: 'text.primary' }}
                      >
                        {t('result_chart.prompt_task')}:{' '}
                        <b>{chosenAiInputs.chosen_prompt_task}</b>
                      </Typography>
                    )}
                    {chosenAiInputs.chosen_temperature && (
                      <Typography
                        variant='body2'
                        sx={{ color: 'text.primary' }}
                      >
                        {t('result_chart.temperature')}:{' '}
                        <b>{chosenAiInputs.chosen_temperature}</b>
                      </Typography>
                    )}
                  </Box>
                </>
              )}
            </>
          ) : (
            <BoxCurveChart
              scores={scores}
              isGlobal={viewGlobal}
              role={ROLES.STUDENT}
            />
          )}

          {/* Buttons */}
          <Box
            textAlign='center'
            mt={3}
            sx={{
              display: 'flex',
              flexDirection: isMobile ? 'column' : 'row',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Button
              variant='contained'
              color='primary'
              onClick={() => setShowScoreChart(!showScoreChart)}
              disabled={loading}
              sx={{ mb: isMobile ? 3 : 0 }}
            >
              {showScoreChart
                ? t('result_chart.next_button')
                : t('result_chart.back_button')}
            </Button>
            {!showScoreChart && (
              <>
                <Button
                  variant='contained'
                  color='primary'
                  onClick={toggleViewMode}
                  disabled={loading}
                  sx={{ ml: 2, mb: isMobile ? 3 : 0 }}
                >
                  {viewGlobal
                    ? t('result_chart.class_scores_button')
                    : t('result_chart.global_scores_button')}
                </Button>
                <Button
                  variant='contained'
                  color='primary'
                  onClick={() => fetchScores(viewGlobal)}
                  disabled={loading}
                  sx={{ ml: 2 }}
                >
                  {t('result_chart.refresh_results_button')}
                </Button>
              </>
            )}
          </Box>
        </>
      )}
    </Paper>
  );
};

export default ResultCharts;
