import React, { useState, useEffect } from 'react';
import { Paper, Box, Button, CircularProgress } from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { useTranslation } from 'react-i18next';

import { ROLES } from '~/utils/constants';
import BellCurveChart from '~/components/exercises/shared/BellCurveChart';
import { useGetScores } from '~/hooks/useGetScores';

interface InstructorBellCurveChartsProps {
  classSessionId: string;
}

const InstructorBellCurveCharts: React.FC<InstructorBellCurveChartsProps> = ({
  classSessionId,
}) => {
  const theme = useTheme();
  const { t } = useTranslation();
  const [scores, setScores] = useState<any>(null);
  const [globalScores, setGlobalScores] = useState<any>(null);
  const [viewGlobal, setViewGlobal] = useState(false); // Toggle between local and global scores
  const [loadingGlobal, setLoadingGlobal] = useState(false); // Separate loading state for global scores
  const { getScores, loading: loadingClassmate } = useGetScores();

  // Fetch local scores (classmate scores)
  useEffect(() => {
    const fetchScores = async () => {
      if (!classSessionId) {
        return;
      }
      const scores = await getScores({
        global: false,
        classSessionId,
      });
      setScores(scores);
    };
    fetchScores();
  }, [getScores, classSessionId]);

  // Fetch global scores when required
  const fetchGlobalScores = async () => {
    if (!classSessionId) {
      return;
    }
    if (!globalScores && !loadingGlobal) {
      setLoadingGlobal(true);
      const scores = await getScores({
        global: true,
        classSessionId,
      });
      setGlobalScores(scores);
      setLoadingGlobal(false);
    }
    setViewGlobal(true);
  };

  const toggleViewMode = () => {
    if (!viewGlobal) {
      fetchGlobalScores();
    } else {
      setViewGlobal(false); // Switch back to classmate scores
    }
  };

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
      {(loadingClassmate && !scores) || (loadingGlobal && !globalScores) ? (
        <Box textAlign='center' py={4}>
          <CircularProgress />
        </Box>
      ) : (
        <>
          <BellCurveChart
            scores={viewGlobal ? globalScores : scores}
            isGlobal={viewGlobal}
            role={ROLES.INSTRUCTOR}
          />
          <Box textAlign='center' mt={3}>
            <Button
              variant='outlined'
              color='primary'
              onClick={toggleViewMode}
              disabled={loadingClassmate || loadingGlobal}
            >
              {viewGlobal
                ? t('result_chart.class_scores_button')
                : t('result_chart.global_scores_button')}
            </Button>
          </Box>
        </>
      )}
    </Paper>
  );
};

export default InstructorBellCurveCharts;
