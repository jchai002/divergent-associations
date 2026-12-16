import {
  Stepper,
  Step,
  StepLabel,
  Box,
  StepIconProps,
  StepConnector,
} from '@mui/material';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { EXERCISE_EMOJIS, ExerciseType } from '~/utils/constants';
import { styled } from '@mui/system';

const ExerciseStepper = ({
  currentExercise,
  currentStepIndex,
}: {
  currentExercise: string | null;
  currentStepIndex: number;
}) => {
  const { t } = useTranslation();

  // Custom StepIcon with enhanced size while keeping the default style
  const CustomStepIcon = (props: StepIconProps) => {
    const { active, completed, icon } = props;

    return (
      <Box
        sx={{
          fontSize: '1.2rem', // Adjust size of the number or icon inside
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: '33px', // Adjust circle size
          height: '33px',
          borderRadius: '50%',
          backgroundColor: completed
            ? 'primary.main'
            : active
              ? 'secondary.main'
              : 'grey.300',
          color: 'white',
        }}
      >
        {icon}
      </Box>
    );
  };

  // Custom StepConnector to ensure lines are centered
  const CustomStepConnector = styled(StepConnector)(({ theme }) => ({
    '& .MuiStepConnector-line': {
      borderColor: theme.palette.grey[300],
      borderWidth: 2, // Adjust the thickness of the line
      marginLeft: '4px', // Align with the custom icon size (36px / 2)
    },
  }));

  return (
    <Stepper
      activeStep={currentExercise ? currentStepIndex : -1}
      orientation='vertical'
      connector={<CustomStepConnector />} // Use custom connector
    >
      {(Object.keys(EXERCISE_EMOJIS) as ExerciseType[]).map((exercise) => (
        <Step key={exercise}>
          <StepLabel StepIconComponent={CustomStepIcon}>
            <Box
              sx={{
                fontSize: '1.2rem', // Text size matches icon size
                display: 'flex',
                alignItems: 'center',
                marginLeft: '12px', // Space between icon and text
              }}
            >
              {EXERCISE_EMOJIS[exercise]} {t(`exercise_title.${exercise}`)}
            </Box>
          </StepLabel>
        </Step>
      ))}
    </Stepper>
  );
};

export default ExerciseStepper;
