import React, { useState, useEffect, useRef } from 'react';

import {
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  useTheme,
  useMediaQuery,
} from '@mui/material';
import dynamic from 'next/dynamic';
import { useTranslation } from 'react-i18next';

import { EXERCISE_TYPES_ARRAY, ROLES, ExerciseType } from '~/utils/constants';

interface ResultTableProps {
  tableData: Array<{
    name: string;
    stats: {
      mean: number | null;
      top_score: number | null;
    };
    user_score: number | null;
  }>;
  isGlobal?: boolean;
}

const ResultTable: React.FC<ResultTableProps> = ({
  tableData,
  isGlobal = false,
}) => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const { t } = useTranslation();

  return (
    <TableContainer component={Paper} sx={{ p: isMobile ? 1 : 3 }}>
      <Table
        sx={{ minWidth: isMobile ? 300 : 650 }}
        size={isMobile ? 'small' : 'medium'}
        aria-label='a dense table'
      >
        <TableHead>
          <TableRow>
            <TableCell>{t('result_table.title')}</TableCell>
            <TableCell align='right'>{t('result_table.score')}</TableCell>
            <TableCell align='right'>{t('result_table.mean')}</TableCell>
            <TableCell align='right'>{t('result_table.top_score')}</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {tableData.map((data, index) => (
            <TableRow
              key={index}
              sx={{ '&:last-child td, &:last-child th': { border: 0 } }}
            >
              <TableCell component='th' scope='row'>
                {data.name}
              </TableCell>

              <TableCell align='right'>
                {data.user_score !== null && data.user_score !== undefined
                  ? data.user_score.toFixed(1)
                  : '/'}
              </TableCell>

              <TableCell align='right'>
                {data.stats.mean !== null && data.stats.mean !== undefined
                  ? data.stats.mean.toFixed(1)
                  : '/'}
              </TableCell>

              <TableCell align='right'>
                {data.stats.top_score !== null &&
                data.stats.top_score !== undefined
                  ? data.stats.top_score.toFixed(1)
                  : '/'}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
};

export default ResultTable;
