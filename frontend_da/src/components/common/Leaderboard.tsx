import React from 'react';
import {
  Card,
  CardContent,
  Typography,
  Box,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Avatar,
  Chip,
  CircularProgress,
  Alert,
  useTheme,
} from '@mui/material';
import {
  EmojiEvents as GoldMedal,
  EmojiEvents as SilverMedal,
  EmojiEvents as BronzeMedal,
  Person as PersonIcon,
} from '@mui/icons-material';
import { useTranslation } from 'react-i18next';

export interface LeaderboardEntry {
  id: string;
  name: string;
  score: number;
  completed_at?: string;
  [key: string]: any; // Allow additional properties
}

export interface LeaderboardProps {
  data?: LeaderboardEntry[];
  loading?: boolean;
  error?: string | null;
  title?: string;
  subtitle?: string;
  maxItems?: number;
  showMedals?: boolean;
  scoreLabel?: string;
  nameKey?: string;
  scoreKey?: string;
  dateKey?: string;
  idKey?: string;
  onItemClick?: (entry: LeaderboardEntry) => void;
  emptyMessage?: string;
  errorMessage?: string;
}

const Leaderboard: React.FC<LeaderboardProps> = ({
  data = [],
  loading = false,
  error = null,
  title,
  subtitle,
  maxItems = 5,
  showMedals = true,
  scoreLabel,
  nameKey = 'name',
  scoreKey = 'score',
  dateKey = 'completed_at',
  idKey = 'id',
  onItemClick,
  emptyMessage,
  errorMessage,
}) => {
  const { t } = useTranslation();
  const theme = useTheme();

  // Use provided data or default to empty array
  const leaderboardData = data.slice(0, maxItems);

  const getMedalIcon = (position: number) => {
    if (!showMedals) {
      return <PersonIcon sx={{ color: theme.palette.text.secondary, fontSize: 24 }} />;
    }

    switch (position) {
      case 1:
        return <GoldMedal sx={{ color: '#FFD700', fontSize: 32 }} />;
      case 2:
        return <SilverMedal sx={{ color: '#C0C0C0', fontSize: 32 }} />;
      case 3:
        return <BronzeMedal sx={{ color: '#CD7F32', fontSize: 32 }} />;
      default:
        return <PersonIcon sx={{ color: theme.palette.text.secondary, fontSize: 24 }} />;
    }
  };

  const getPositionColor = (position: number) => {
    switch (position) {
      case 1:
        return theme.palette.warning.main;
      case 2:
        return theme.palette.text.secondary;
      case 3:
        return '#CD7F32';
      default:
        return theme.palette.primary.main;
    }
  };

  const formatName = (name: string) => {
    // Only apply privacy protection for email format names
    if (name.includes('@')) {
      const [username] = name.split('@');

      // Show first 3 characters, hide the rest with 'x' for email usernames
      if (username.length <= 2) {
        return username; // If length is 3 or less, show as is
      }

      const firstThree = username.substring(0, 3);
      const hiddenPart = '*'.repeat(username.length - 3);
      return firstThree + hiddenPart;
    }

    // For non-email names, show as is
    return name;
  };

  const formatScore = (score: number) => {
    return score.toFixed(1);
  };

  const formatDate = (dateString?: string) => {
    if (!dateString) return '';
    return new Date(dateString).toLocaleDateString();
  };

  if (loading) {
    return (
      <Card sx={{ maxWidth: 600, mx: 'auto', mt: 2 }}>
        <CardContent>
          <Box display="flex" justifyContent="center" alignItems="center" minHeight={200}>
            <CircularProgress />
          </Box>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card sx={{ maxWidth: 600, mx: 'auto', mt: 2 }}>
        <CardContent>
          <Alert severity="error">{errorMessage || t('leaderboard.loading_error')}</Alert>
        </CardContent>
      </Card>
    );
  }

  if (leaderboardData.length === 0) {
    return (
      <Card sx={{ maxWidth: 600, mx: 'auto', mt: 2 }}>
        <CardContent>
          <Typography variant="h6" align="center" color="text.secondary">
            {emptyMessage || t('leaderboard.no_data')}
          </Typography>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card sx={{  mx: 'auto', mt: 2 }}>
      <CardContent>
        <Typography
          variant="h6"
          component="h2"
          align="center"
          gutterBottom
          sx={{
            color: theme.palette.text.primary,
            fontWeight: 600,
            mb: 3
          }}
        >
          🏆 {title || t('leaderboard.title')}
        </Typography>

        <Typography
          variant="body2"
          align="center"
          color="text.secondary"
          sx={{ mb: 3 }}
        >
          {subtitle || t('leaderboard.subtitle')}
        </Typography>

        <List sx={{ p: 0 }}>
          {leaderboardData.map((entry, index) => {
            const position = index + 1;
            const isTopThree = position <= 3;
            const entryId = entry[idKey] || entry.id;
            const entryName = entry[nameKey] || entry.name;
            const entryScore = entry[scoreKey] || entry.score;
            const entryDate = entry[dateKey] || entry.completed_at;

            return (
              <ListItem
                key={entryId}
                onClick={() => onItemClick?.(entry)}
                sx={{
                  borderRadius: 2,
                  mb: 1,
                  backgroundColor: isTopThree
                    ? theme.palette.background.default
                    : 'transparent',
                  border: isTopThree
                    ? `2px solid ${getPositionColor(position)}`
                    : `1px solid ${theme.palette.divider}`,
                  '&:hover': {
                    backgroundColor: theme.palette.background.default,
                    cursor: onItemClick ? 'pointer' : 'default',
                  },
                  transition: 'all 0.2s ease-in-out',
                }}
              >
                <ListItemIcon sx={{ minWidth: 48 }}>
                  {getMedalIcon(position)}
                </ListItemIcon>

                <ListItemText
                  primary={
                    <Box display="flex" alignItems="center" gap={2}>
                      <Typography
                        variant="h6"
                        sx={{
                          fontWeight: isTopThree ? 600 : 500,
                          color: theme.palette.text.primary,
                        }}
                      >
                        #{position}
                      </Typography>

                      <Typography
                        variant="body1"
                        sx={{
                          fontWeight: isTopThree ? 600 : 400,
                          color: theme.palette.text.primary,
                          flexGrow: 1,
                        }}
                      >
                        {formatName(entryName)}
                      </Typography>

                      <Chip
                        label={`${formatScore(entryScore)} ${scoreLabel || t('leaderboard.points')}`}
                        size="small"
                        sx={{
                          backgroundColor: getPositionColor(position),
                          color: 'white',
                          fontWeight: 600,
                          '& .MuiChip-label': {
                            px: 1.5,
                          },
                        }}
                      />
                    </Box>
                  }
                  secondary={
                    <Typography
                      variant="caption"
                      color="text.secondary"
                      sx={{ mt: 0.5 }}
                    >
                      {entryDate ? `${t('leaderboard.completed_on')} ${formatDate(entryDate)}` : ''}
                    </Typography>
                  }
                />
              </ListItem>
            );
          })}
        </List>

        <Box mt={3} textAlign="center">
          <Typography variant="caption" color="text.secondary">
            {t('leaderboard.rankings_note')}
          </Typography>
        </Box>
      </CardContent>
    </Card>
  );
};

export default Leaderboard;
