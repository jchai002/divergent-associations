import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useGetTopIndividualScores } from '~/hooks/useGetTopIndividualScores';
import Leaderboard, { LeaderboardEntry } from './Leaderboard';

const IndividualLeaderboard: React.FC = () => {
  const { t } = useTranslation();
  const { getTopIndividualScores, loading } = useGetTopIndividualScores();
  const [leaderboardData, setLeaderboardData] = useState<LeaderboardEntry[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchLeaderboard = async () => {
      try {
        const data = await getTopIndividualScores();
        if (data) {
          console.log(data);
          // Transform API data to LeaderboardEntry format
          const transformedData: LeaderboardEntry[] = data.map((entry: any) => ({
            id: entry.student_session_id,
            name: entry.email,
            score: entry.score,
            completed_at: entry.completed_at,
          }));
          setLeaderboardData(transformedData);
        }
      } catch (err) {
        setError(t('leaderboard.loading_error'));
      }
    };

    fetchLeaderboard();
  }, [getTopIndividualScores, t]);

  return (
    <Leaderboard
      data={leaderboardData}
      loading={loading}
      error={error}
      title={t('leaderboard.title')}
      subtitle={t('leaderboard.subtitle')}
      maxItems={5}
      showMedals={true}
      scoreLabel={t('leaderboard.points')}
      emptyMessage={t('leaderboard.no_data')}
      errorMessage={t('leaderboard.loading_error')}
    />
  );
};

export default IndividualLeaderboard;
