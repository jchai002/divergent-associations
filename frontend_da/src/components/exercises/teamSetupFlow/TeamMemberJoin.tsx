import React, { useState } from 'react';
import { Box, TextField, Button, CircularProgress } from '@mui/material';
import { useJoinTeamExercise } from '~/hooks/useJoinTeamExercise';
import { useTranslation } from 'react-i18next';
import { useSession } from '~/contexts/SessionContext';

interface TeamMemberJoinProps {
  onJoinSuccess: (facilitatorName: string) => void;
}

const TeamMemberJoin: React.FC<TeamMemberJoinProps> = ({ onJoinSuccess }) => {
  const { t } = useTranslation();
  const [inviteCode, setInviteCode] = useState('');
  const { joinTeamExercise, loading } = useJoinTeamExercise();
  const { currentClassSession } = useSession();

  const handleJoin = async () => {
    // Regex to match the 8-character invite code
    const codeMatch = inviteCode.match(/\b[0-9A-F]{8}\b/);
    const code = codeMatch ? codeMatch[0] : inviteCode; // Extract code or use input as is
    const response = await joinTeamExercise({
      inviteCode: code,
      classSessionId: currentClassSession as string,
    });

    const facilitatorName =
      response?.facilitator_name ||
      t('team_member_join.default_facilitator_name');
    onJoinSuccess(facilitatorName);
  };

  return (
    <Box sx={{ textAlign: 'center', p: 3 }}>
      <TextField
        label={t('team_member_join.enter_invite_code')}
        variant='outlined'
        fullWidth
        value={inviteCode}
        onChange={(e) => setInviteCode(e.target.value)}
        disabled={loading}
        sx={{ mb: 2 }}
      />
      <Box sx={{ display: 'flex', justifyContent: 'center', mb: 2 }}>
        <Button
          variant='contained'
          color='primary'
          onClick={handleJoin}
          disabled={loading || !inviteCode}
          sx={{ mt: 2 }}
        >
          {loading ? (
            <CircularProgress size={24} color='inherit' />
          ) : (
            t('team_member_join.join_button')
          )}
        </Button>
      </Box>
    </Box>
  );
};

export default TeamMemberJoin;
