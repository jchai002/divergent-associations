import React, { useEffect, useState } from 'react';

import { Box, Typography, useTheme, useMediaQuery } from '@mui/material';
import dynamic from 'next/dynamic';

import ResultTable from './ResultTable';

import {
  calculateStudentBoxPlotData,
  calculateInstructorBoxPlotData,
} from '~/utils/boxPlotUtils';
import { ROLES } from '~/utils/constants';

const Plot = dynamic(() => import('react-plotly.js'), { ssr: false });

interface BoxCurveChartProps {
  scores: {
    [exerciseType: string]: {
      scores: number[];
      user_score?: number | null;
    };
  };
  isGlobal?: boolean;
  role: string;
}

const BoxCurveChart: React.FC<BoxCurveChartProps> = ({
  scores,
  isGlobal = false,
  role,
}) => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const { traces, tableData, annotations } =
    role === ROLES.STUDENT
      ? calculateStudentBoxPlotData(scores, theme, isMobile)
      : calculateInstructorBoxPlotData(scores, theme);
  console.log(scores);

  const calculateChartHeight = (tracesCount: number, isMobile: boolean) => {
    if (tracesCount === 0) {
      return 0;
    } else if (tracesCount === 1) {
      const BASE_HEIGHT = isMobile ? 150 : 180;
      const HEIGHT_PER_ITEM = isMobile ? 150 : 200;
      return BASE_HEIGHT + tracesCount * HEIGHT_PER_ITEM;
    } else {
      const height = isMobile ? tracesCount * 150 : tracesCount * 180;
      return height;
    }
  };

  const chartHeight = calculateChartHeight(traces.length, isMobile);

  return (
    <Box>
      <Box sx={{ mb: 4 }}>
        {role === ROLES.STUDENT && (
          <ResultTable tableData={tableData} isGlobal={isGlobal} />
        )}
      </Box>
      <Box>
        {traces.length > 0 && (
          <Plot
            data={traces.reverse()}
            layout={{
              autosize: true,
              // height: isMobile ? traces.length * 180 : traces.length * 220,
              height: chartHeight,
              yaxis: {
                showgrid: false,
                zeroline: false,
                categorygap: 1,
                color: theme.palette.text.primary,
                linecolor: theme.palette.text.primary,
              },
              xaxis: {
                title: { text: 'Score' },
                showgrid: true,
                zeroline: false,
                color: theme.palette.text.primary,
                linecolor: theme.palette.text.primary,
                range: [40, 100],
              },
              annotations: role === ROLES.STUDENT ? annotations : [],
              plot_bgcolor: theme.palette.background.paper,
              paper_bgcolor: theme.palette.background.paper,
              showlegend: false,
              margin: {
                l: 110,

                autoexpand: true,
              },
            }}
            config={{
              responsive: true,
            }}
            useResizeHandler={true}
            style={{
              width: '100%',
              height: '100%',
            }}
            key={traces.length}
          />
        )}
      </Box>
    </Box>
  );
};

export default BoxCurveChart;
