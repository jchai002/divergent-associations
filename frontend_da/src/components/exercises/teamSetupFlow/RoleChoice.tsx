import React from 'react';

import {
  Box,
  Button,
  Typography,
  List,
  ListItem,
  Divider,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import { useTranslation } from 'react-i18next';

interface RoleChoiceProps {
  exerciseId: string;
  onRoleSelect: (role: 'facilitator' | 'teamMember') => void;
  role: 'facilitator' | 'teamMember' | null;
  isHumanBotCollab: boolean;
}

const RoleChoice: React.FC<RoleChoiceProps> = ({
  exerciseId,
  onRoleSelect,
  role,
  isHumanBotCollab,
}) => {
  const { t } = useTranslation();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));

  const instructions = [
    t('role_choice.instruction_1'), // "Please remember your unique session ID shown above in blue."
    isHumanBotCollab
      ? t('role_choice.instruction_2') // Use this if isHumanBotCollab is true
      : t('role_choice.instruction_2_1'), // Use this if isHumanBotCollab is false // "Turn around to your classmates and find members of five to work with."
    t('role_choice.instruction_3'), // "Once you are with your group, choose a group facilitator."
    t('role_choice.instruction_4'), // "You will be given five minutes to discuss and complete the creativity task together."
  ];

  return (
    <Box
      sx={{
        maxWidth: 800,
        margin: '0 auto',
        padding: 3,
        textAlign: 'center',
        backgroundColor: 'background.default',
      }}
    >
      {/* Instructions */}
      <Typography
        variant='h6'
        sx={{
          color: 'text.secondary',
          mb: 2,
          fontWeight: 'bold',
          textAlign: 'left',
        }}
      >
        {t('role_choice.instructions_heading')}
      </Typography>

      <List sx={{ listStyleType: 'decimal', pl: 4, mb: 4 }}>
        {instructions.map((instruction, index) => (
          <ListItem
            key={index}
            sx={{
              display: 'list-item',
            }}
          >
            <Typography variant='body1' sx={{ color: 'text.primary' }}>
              {instruction}
            </Typography>
          </ListItem>
        ))}
      </List>

      {/* Special Note */}
      <Typography
        variant='body1'
        sx={{
          color: 'primary.main',
          fontWeight: 'bold',
          mb: 4,
          textAlign: 'left',
        }}
      >
        {t('role_choice.special_instruction')}
      </Typography>

      <Divider sx={{ my: 6 }} />

      {/* Role Selection Buttons */}
      {!role && (
        <Box
          display='flex'
          flexDirection={isMobile ? 'column' : 'row'}
          justifyContent='center'
          gap={2}
          my={4}
        >
          <Button
            variant='contained'
            color='primary'
            onClick={() => onRoleSelect('facilitator')}
            sx={{ minWidth: '150px', width: '100%' }} // Ensure buttons take full width on mobile
          >
            {t(
              isHumanBotCollab
                ? 'role_choice.facilitator_button_one'
                : 'role_choice.facilitator_button_two'
            )}
          </Button>
          <Button
            variant='contained'
            color='secondary'
            onClick={() => onRoleSelect('teamMember')}
            sx={{ minWidth: '150px', width: '100%' }} // Ensure buttons take full width on mobile
          >
            {t('role_choice.team_member_button')}
          </Button>
        </Box>
      )}
    </Box>
  );
};

export default RoleChoice;
