import React from 'react';

import { Box, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';

interface TeamMemberInstructionsProps {
  facilitatorName: string;
}

const TeamMemberInstructions: React.FC<TeamMemberInstructionsProps> = ({
  facilitatorName,
}) => {
  const { t } = useTranslation();

  // Determine if the facilitator's name ends with "s"
  const possessiveName = facilitatorName.endsWith('s')
    ? `${facilitatorName}'`
    : `${facilitatorName}'s`;

  return (
    <Box
      display='flex'
      flexDirection='column'
      alignItems='center'
      justifyContent='center'
      textAlign='center'
      p={3}
    >
      <Typography variant='h6' gutterBottom>
        {t('team_member_instructions.join_success')}
      </Typography>
      <Typography variant='body1'>
        {t('team_member_instructions.start_exercise_instructions')}
      </Typography>
    </Box>
  );
};

export default TeamMemberInstructions;
