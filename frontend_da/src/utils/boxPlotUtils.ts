import { Theme, useMediaQuery } from '@mui/material';
import { useTranslation } from 'react-i18next';

import { EXERCISE_TYPES_ARRAY } from '~/utils/constants';

export const calculateStudentBoxPlotData = (
  scores: {
    [exerciseType: string]: { scores: number[]; user_score?: number | null };
  },
  theme: Theme,
  isMobile: boolean
) => {
  if (!scores || typeof scores !== 'object') {
    return {
      traces: [],
      tableData: [],
      annotations: [],
    };
  }
  const getExerciseName = (exerciseType: string): string => {
    const exercise = EXERCISE_TYPES_ARRAY.find(
      (item) => item.id === exerciseType
    );
    return exercise
      ? `${t(exercise.labelKey)}`.replace('Exercise', '').trim()
      : exerciseType;
  };

  const { t } = useTranslation();
  const traces: any[] = [];
  const tableData: any[] = [];
  const annotations: any[] = [];

  Object.entries(scores).forEach(([exerciseType, { scores, user_score }]) => {
    if (user_score !== null && scores.length > 0) {
      const mean =
        scores.reduce((sum, score) => sum + score, 0) / scores.length;
      const topScore = Math.max(...scores);

      traces.push({
        x: scores,
        type: 'box',
        name: getExerciseName(exerciseType),
        boxpoints: 'Outliers',
        jitter: 0,
        pointpos: 0,
        marker: {
          // color: 'rgb(8,81,156)',
          color: theme.palette.primary.main,
          outliercolor: 'rgba(219, 64, 82, 0.6)',
          line: {
            outliercolor: theme.palette.primary.main,
            outlierwidth: 2,
          },
        },
      });

      tableData.push({
        name: getExerciseName(exerciseType),
        user_score: user_score,
        stats: {
          mean,
          top_score: topScore,
        },
      });

      annotations.push({
        y: getExerciseName(exerciseType),
        x: user_score,
        xref: 'x',
        yref: 'y',
        text: `Your Score: ${user_score}`,
        showarrow: true,
        arrowhead: 1,
        ax: 0,
        ay: isMobile ? -20 : -50,
        font: {
          color: theme.palette.text.primary,
          size: 10,
        },
        arrowcolor: theme.palette.secondary.main,
      });
    }
  });

  return {
    traces,
    tableData,
    annotations,
  };
};

export const calculateInstructorBoxPlotData = (
  scores: {
    [exerciseType: string]: { scores: number[] };
  },
  theme: Theme
) => {
  if (!scores || typeof scores !== 'object') {
    return {
      traces: [],
      tableData: [],
      annotations: [],
    };
  }
  const getExerciseName = (exerciseType: string): string => {
    const exercise = EXERCISE_TYPES_ARRAY.find(
      (item) => item.id === exerciseType
    );
    return exercise
      ? `${t(exercise.labelKey)}`.replace('Exercise', '').trim()
      : exerciseType;
  };

  const { t } = useTranslation();
  const traces: any[] = [];
  const tableData: any[] = [];
  const annotations: any[] = []; // Always empty for instructors

  Object.entries(scores).forEach(([exerciseType, { scores }]) => {
    if (scores.length > 0) {
      const mean =
        scores.reduce((sum, score) => sum + score, 0) / scores.length;
      const topScore = Math.max(...scores);

      traces.push({
        x: scores,
        type: 'box',
        name: getExerciseName(exerciseType),
        boxpoints: 'Outliers',
        jitter: 0,
        pointpos: 0,
        marker: {
          color: theme.palette.primary.main,
          outliercolor: 'rgba(219, 64, 82, 0.6)',
          line: {
            outliercolor: theme.palette.primary.main,
            outlierwidth: 2,
          },
        },
      });

      tableData.push({
        name: getExerciseName(exerciseType),
        stats: {
          mean,
          top_score: topScore,
        },
      });
    }
  });

  return {
    traces,
    tableData,
    annotations, // Always empty
  };
};
