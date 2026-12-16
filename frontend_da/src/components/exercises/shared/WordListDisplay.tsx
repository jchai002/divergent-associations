import React from 'react';
import { Box, Typography, useTheme } from '@mui/material';
import { useTranslation } from 'react-i18next';

interface WordListDisplayProps {
  words: string[];
}

const WordListDisplay: React.FC<WordListDisplayProps> = ({ words }) => {
  const theme = useTheme();
  const { t } = useTranslation();

  return (
    <Box textAlign='center'>
      <Box
        component='pre'
        sx={{
          backgroundColor: 'background.paper',
          padding: 2,
          borderRadius: 1,
          whiteSpace: 'pre-wrap',
          textAlign: 'left',
          overflow: 'auto',
          maxHeight: '300px',
          mb: 12,
        }}
      >
        <Typography variant='h5' gutterBottom>
          {t('word_list_display.ai_generated_words')}
        </Typography>
        {words.map((word, index) => (
          <Typography
            key={index}
            component='div'
            sx={{ display: 'flex', fontFamily: 'monospace' }}
          >
            <Box component='span' sx={{ marginRight: 1 }}>
              {index + 1}.
            </Box>
            <Box component='span' sx={{ color: theme.palette.primary.main }}>
              {word}
            </Box>
          </Typography>
        ))}
      </Box>
    </Box>
  );
};

export default WordListDisplay;
