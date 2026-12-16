import React, { useState } from 'react';

import {
  Box,
  Typography,
  Divider,
  List,
  ListItem,
  ListItemText,
  Button,
} from '@mui/material';
import { useTranslation } from 'react-i18next';

import HumanBotCollabExerciseContent from './shared/HumanBotCollabExerciseContent';
import TeamExerciseWizard from './teamSetupFlow/TeamExerciseWizard';

import { ExerciseProps } from '~/interfaces/ExerciseInterfaces';
import { EXERCISE_EMOJIS } from '~/utils/constants';
import { TrialStatusBanner } from '~/components/common/TrialStatusBanner';
import { useAuth } from '~/contexts/AuthContext';

const AugmentedTeamExercise: React.FC<ExerciseProps> = ({ id }) => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [step, setStep] = useState(1); // Step 1: Prep screen, Step 2: Exercise form

  const handleStart = () => {
    setStep(2);
  };

  // Instructions for the prep screen
  const prepInstructions = [
    t('augmented_team_exercise.instructions_point_1'),
    t('augmented_team_exercise.instructions_point_2'),
  ];

  return (
    <Box
      sx={{
        maxWidth: '800px',
        margin: '0 auto',
        padding: 3,
      }}
    >
      <TrialStatusBanner
        is_trial_instructor={user?.is_trial_instructor || false}
        is_trial_student={user?.is_trial_student || false}
      />
      {/* Title */}
      <Typography
        variant='h4'
        gutterBottom
        sx={{
          color: 'primary.main',
          fontWeight: 'bold',
          textAlign: 'center',
        }}
      >
        {t('augmented_team_exercise.title')}
      </Typography>

      {/* Subheader */}
      <Typography
        variant='h4'
        component='p'
        sx={{ color: 'text.primary', mb: 2, textAlign: 'center' }}
      >
        {EXERCISE_EMOJIS['augmented_team']}
      </Typography>

      <Divider sx={{ my: 6 }} />

      {/* Step 1: Prep Screen */}
      {step === 1 && (
        <Box>
          {/* Instructions */}
          <Typography
            variant='body1'
            component='p'
            sx={{ color: 'text.secondary', fontWeight: 500 }}
          >
            {t('augmented_team_exercise.instructions_description')}
          </Typography>

          <List sx={{ listStyleType: 'disc', pl: 4, color: 'text.primary' }}>
            {prepInstructions.map((instruction, index) => (
              <ListItem key={index} sx={{ display: 'list-item' }}>
                <ListItemText
                  primary={instruction}
                  sx={{ color: 'text.primary' }}
                />
              </ListItem>
            ))}
          </List>

          <Divider sx={{ my: 6 }} />

          {/* Proceed Button */}
          <Button
            variant='contained'
            color='primary'
            onClick={handleStart}
            fullWidth
            sx={{
              mt: 4,
              fontWeight: 'bold',
              color: 'textButton',
            }}
          >
            {t('augmented_team_exercise.start_button')}
          </Button>
        </Box>
      )}

      {/* Step 2: Exercise Form */}
      {step === 2 && (
        <Box>
          <TeamExerciseWizard
            id={id}
            exerciseContent={
              <HumanBotCollabExerciseContent canEditWords={true} id={id} />
            }
            isHumanBotCollab={true}
          />
        </Box>
      )}
    </Box>
  );
};

export default AugmentedTeamExercise;
