import React from 'react';
import { useTranslation } from 'react-i18next';
import Leaderboard, { LeaderboardEntry } from './Leaderboard';

const LLMLeaderboard: React.FC = () => {
  const { t } = useTranslation();

  // Hard-coded LLM leaderboard data
  const llmData: LeaderboardEntry[] = [
    {
      id: 'gpt-4',
      name: 'GPT-4',
      score: 95.2,
      completed_at: '2024-01-15T10:30:00Z',
    },
    {
      id: 'claude-3',
      name: 'Claude-3',
      score: 93.8,
      completed_at: '2024-01-15T11:15:00Z',
    },
    {
      id: 'gpt-3.5',
      name: 'GPT-3.5',
      score: 91.5,
      completed_at: '2024-01-15T12:00:00Z',
    },
    {
      id: 'gemini-pro',
      name: 'Gemini Pro',
      score: 89.7,
      completed_at: '2024-01-15T12:45:00Z',
    },
    {
      id: 'llama-2',
      name: 'Llama-2',
      score: 87.3,
      completed_at: '2024-01-15T13:30:00Z',
    },
  ];

  return (
    <Leaderboard
      data={llmData}
      loading={false}
      error={null}
      title={t('llm_leaderboard.title')}
      subtitle={t('llm_leaderboard.subtitle')}
      maxItems={5}
      showMedals={true}
      scoreLabel={t('llm_leaderboard.accuracy')}
      emptyMessage={t('llm_leaderboard.no_data')}
      errorMessage={t('llm_leaderboard.loading_error')}
    />
  );
};

export default LLMLeaderboard;
