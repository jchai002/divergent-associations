// @ts-nocheck
import React from 'react';

import { Box, Typography, useTheme, useMediaQuery } from '@mui/material';
import * as echarts from 'echarts/core';
import ReactEcharts from 'echarts-for-react';
import { useTranslation } from 'react-i18next';

import { processWords } from '~/utils/format';

interface ScoreChartProps {
  score: string | number | null;
  matrix: string; // Assuming matrix is an array of [x, y, value]
  words: any[];
}

const getOption = (
  indexes: string[],
  yAxisWords: string[],
  matrix: [number, number, number][],
  colors: {
    labelColor: string;
    axisLineColor: string;
    inRangeColors: string[];
    heatmapLabelColor: string;
    shadowColor: string;
    backgroundColor: string;
  },
  isMobile: boolean
) => ({
  grid: {
    height: '90%',
    backgroundColor: colors.backgroundColor,
    left: isMobile ? '10%' : '18%',
    right: isMobile ? '10%' : '5%',
    bottom: isMobile ? '10%' : '5%',
  },
  xAxis: {
    type: 'category' as const,
    data: indexes,
    nameLocation: 'middle',
    splitArea: { show: true },
    axisTick: { alignWithLabel: true },
    axisLabel: {
      textStyle: {
        color: colors.labelColor,
        fontSize: isMobile ? 10 : 14,
        fontWeight: 'bold',
      },
    },
    splitLine: { show: true, lineStyle: { color: colors.axisLineColor } },
  },
  yAxis: {
    type: 'category' as const,
    data: isMobile ? indexes : yAxisWords,
    nameLocation: 'middle',
    inverse: true,
    axisLabel: {
      textStyle: {
        color: colors.labelColor,
        fontSize: isMobile ? 10 : 14,
        fontWeight: 'bold',
      },
    },
    axisTick: { alignWithLabel: true },
    splitLine: { show: true, lineStyle: { color: colors.axisLineColor } },
    splitArea: { show: true },
  },
  visualMap: {
    min: 60,
    max: 110,
    calculable: true,
    orient: 'horizontal',
    left: 'center',
    bottom: '15%',
    show: false,
    inRange: { color: colors.inRangeColors },
  },
  series: [
    {
      name: 'Punch PageContainer',
      type: 'heatmap',
      data: matrix,
      label: {
        show: true,
        color: colors.heatmapLabelColor,
        formatter: (params: any) => Math.floor(params.value[2]),
      },
      emphasis: {
        itemStyle: {
          shadowBlur: 10,
          shadowColor: colors.shadowColor,
        },
      },
    },
  ],
});

const ScoreChart: React.FC<ScoreChartProps> = ({ score, matrix, words }) => {
  const theme = useTheme();
  const { t } = useTranslation();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const indexes = Array.from({ length: 10 }, (_, i) => `(${i + 1})`);
  const yAxisWords = processWords(words);
  const parsedMatrix = JSON.parse(matrix);

  return (
    <Box>
      <Box textAlign='center' mb={3}>
        <Typography variant='h5' component='h2'>
          {t('result_chart.your_score')}:{' '}
          <span style={{ color: theme.palette.primary.main }}>{score}</span>
        </Typography>
      </Box>
      <ReactEcharts
        option={getOption(
          indexes,
          yAxisWords,
          parsedMatrix,
          theme.additions.chart,
          isMobile
        )}
        echarts={echarts}
        style={{
          height: isMobile ? '300px' : theme.additions.chart.height,
          width: '100%',
          padding: theme.additions.chart.padding,
        }}
      />
      {isMobile && (
        <Box mt={2} textAlign='center'>
          <Typography variant='subtitle2' color='text.secondary'>
            {yAxisWords.join(', ')}
          </Typography>
        </Box>
      )}
    </Box>
  );
};

export default ScoreChart;
