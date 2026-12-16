import React, { useEffect, useState } from 'react';

import { Box, Typography, useTheme, useMediaQuery } from '@mui/material';
import dynamic from 'next/dynamic';
import { useTranslation } from 'react-i18next';

import {
  calculateStudentBellCurveData,
  calculateInstructorBellCurveData,
} from '~/utils/bellCurveUtils';
import { EXERCISE_TYPES_ARRAY, ROLES, ExerciseType } from '~/utils/constants';
const Plot = dynamic(() => import('react-plotly.js'), { ssr: false });

interface BellCurveChartProps {
  scores: {
    [exerciseType: string]: {
      scores: number[];
      user_score?: number | null;
    };
  };
  isGlobal?: boolean;
  role: string;
}

const BellCurveChart: React.FC<BellCurveChartProps> = ({
  scores,
  isGlobal = false,
  role,
}) => {
  const { t } = useTranslation();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const [chartsData, setChartsData] = useState<
    {
      exerciseType: ExerciseType;
      data: any[];
      layout: any;
      title: string;
      stats: any;
    }[]
  >([]);

  useEffect(() => {
    const isInstructor = role === ROLES.INSTRUCTOR;

    const data = EXERCISE_TYPES_ARRAY.filter(({ id }) => {
      if (!scores) {
        return false;
      }
      const exerciseData = scores[id];
      if (isInstructor) {
        return exerciseData?.scores?.length > 0;
      }
      return (
        exerciseData?.user_score !== null && exerciseData?.scores?.length > 0
      );
    }).map(({ id, labelKey }) => {
      const exerciseData = scores[id];
      const { data, layout, stats } = isInstructor
        ? calculateInstructorBellCurveData(exerciseData?.scores || [], theme)
        : calculateStudentBellCurveData(
          exerciseData?.scores || [],
          theme,
          exerciseData?.user_score || null
        );

      return {
        exerciseType: id,
        title: `${t(labelKey)}`,
        data,
        layout,
        stats,
      };
    });

    setChartsData(data);
  }, [scores, role, t, theme]);

  if (chartsData.length === 0) {
    return (
      <Box textAlign='center' p={isMobile ? 1 : 4}>
        <Typography variant='h5' component='h2'>
          {t('result_chart.no_bell_curves')}
        </Typography>
      </Box>
    );
  }

  return (
    <Box>
      {chartsData.map(({ exerciseType, data, layout, title, stats }) => (
        <Box key={exerciseType} mb={6}>
          <Plot
            data={data}
            layout={{
              ...layout,
              title: {
                text: title,
                font: { color: theme.palette.text.primary },
              },
              margin: isMobile ? { l: 30, r: 30, b: 70, t: 70 } : layout.margin, // Adjust margins for mobile
            }}
            style={{
              width: '100%',
              height: isMobile ? '300px' : '400px', // Adjust height for mobile
            }}
            config={{
              displayModeBar: true,
              modeBarButtonsToRemove: [
                'zoom2d',
                'zoomIn2d',
                'zoomOut2d',
                'pan2d',
                'select2d',
                'lasso2d',
                'hoverClosestCartesian',
                'hoverCompareCartesian',
              ],
              modeBarButtonsToKeep: ['resetScale2d', 'autoscale'],
              displaylogo: false,
            }}
          />
          {/* Statistics */}
          <Box
            mt={3}
            display='flex'
            justifyContent='space-between'
            p={isMobile ? 1 : 3}
          >
            {role === ROLES.STUDENT ? (
              <>
                <Typography variant='body1' textAlign='center'>
                  {t(
                    isGlobal
                      ? 'result_chart.global_mean'
                      : 'result_chart.class_mean'
                  )}
                  : {stats.mean.toFixed(2)}
                </Typography>
                <Typography variant='body1' textAlign='center'>
                  {t('result_chart.top_score')}: {stats.topScore.toFixed(2)}
                </Typography>
              </>
            ) : (
              <>
                <Typography variant='body1' textAlign='center'>
                  {t(
                    isGlobal
                      ? 'result_chart.global_mean'
                      : 'result_chart.class_mean'
                  )}
                  : {stats.mean.toFixed(2)}
                </Typography>
                <Typography variant='body1' textAlign='center'>
                  {t('result_chart.standard_deviation')}:{' '}
                  {stats.stdDev.toFixed(2)}
                </Typography>
                <Typography variant='body1' textAlign='center'>
                  {t('result_chart.confidence_interval')}: [
                  {stats.ciLower.toFixed(2)}, {stats.ciUpper.toFixed(2)}]
                </Typography>
              </>
            )}
          </Box>
          <Box
            mt={6}
            sx={{
              height: '1px',
              backgroundColor: 'divider',
            }}
          />
        </Box>
      ))}
    </Box>
  );
};

export default BellCurveChart;
