import React, { useState } from 'react';
import { ExerciseProps } from '~/interfaces/ExerciseInterfaces';
import {
  Box,
  Typography,
  Button,
  CircularProgress,
  Divider,
  List,
  ListItem,
  ListItemText,
} from '@mui/material';

import HumanBotCollabExerciseContent from './shared/HumanBotCollabExerciseContent';
import { useTheme } from '@mui/material/styles';
import { useTranslation } from 'react-i18next';
import { EXERCISE_EMOJIS } from '~/utils/constants';
import { TrialStatusBanner } from '~/components/common/TrialStatusBanner';
import { useAuth } from '~/contexts/AuthContext';

const AIExercise: React.FC<ExerciseProps> = ({ id }) => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [step, setStep] = useState(1); // Step 1: Instructions, Step 2: Exercise
  const theme = useTheme();

  return (
    <Box
      sx={{ maxWidth: theme.additions.layout.formMaxWidth, mx: 'auto', p: 3 }}
    >
      <TrialStatusBanner
        is_trial_instructor={user?.is_trial_instructor || false}
        is_trial_student={user?.is_trial_student || false}
      />
      {/* Title */}
      <Typography
        variant='h4'
        align='center'
        gutterBottom
        sx={{ color: 'primary.main', fontWeight: 'bold' }}
      >
        {t('ai_exercise.title')}
      </Typography>

      {/* Subheader */}
      <Typography
        variant='h4'
        component='p'
        sx={{ color: 'text.primary', mb: 2, textAlign: 'center' }}
      >
        {EXERCISE_EMOJIS['ai']}
      </Typography>

      <Divider sx={{ my: 6 }} />

      {/* Step 1: Instructions */}
      {step === 1 && (
        <Box>
          <Typography
            variant='body1'
            component='p'
            sx={{ color: 'text.secondary', fontWeight: 500 }}
          >
            {t('ai_exercise.instructions_description')}
          </Typography>

          <List sx={{ listStyleType: 'disc', pl: 4, color: 'text.primary' }}>
            <ListItem sx={{ display: 'list-item' }}>
              <ListItemText
                primary={t('ai_exercise.instructions_point_1')}
                sx={{ color: 'text.primary' }}
              />
            </ListItem>
            <ListItem sx={{ display: 'list-item' }}>
              <ListItemText
                primary={t('ai_exercise.instructions_point_2')}
                sx={{ color: 'text.primary' }}
              />
            </ListItem>
          </List>

          <Divider sx={{ my: 6 }} />

          {/* Proceed Button */}
          <Box display='flex' justifyContent='center' mt={2}>
            <Button
              variant='contained'
              color='primary'
              onClick={() => setStep(2)}
            >
              {t('ai_exercise.start_button')}
            </Button>
          </Box>
        </Box>
      )}

      {/* Step 2: Exercise Form */}
      {step === 2 && (
        <HumanBotCollabExerciseContent
          id={id}
          canEditWords={false}
          omitFormFields={['promptName', 'promptTask', 'temperature']}
        />
      )}
    </Box>
  );
};

export default AIExercise;
