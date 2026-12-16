import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import {
  Box,
  Typography,
  CircularProgress,
  Container,
  Divider,
} from '@mui/material';

import TeamMemberJoin from '~/components/exercises/teamSetupFlow/TeamMemberJoin';
import TeamMemberInstructions from '~/components/exercises/teamSetupFlow/TeamMemberInstructions';
import { useJoinTeamExercise } from '~/hooks/useJoinTeamExercise';
import { useAuth } from '~/contexts/AuthContext';
import { useTranslation } from 'react-i18next';
import { useSession } from '~/contexts/SessionContext';

const JoinTeamExercise: React.FC = () => {
  const { t } = useTranslation();
  const router = useRouter();
  const { currentClassSession } = useSession();
  const { inviteCode } = router.query;

  const [successData, setSuccessData] = useState<{
    inviteCode: string;
    facilitatorName: string;
  } | null>(null);

  const [attemptedJoin, setAttemptedJoin] = useState(false);
  const { joinTeamExercise, loading } = useJoinTeamExercise();
  const { isAuthenticated } = useAuth();

  useEffect(() => {
    if (!router.isReady || !inviteCode || attemptedJoin) {
      return; // Ensure router is ready, inviteCode exists, and no duplicate attempts
    }

    if (!isAuthenticated) {
      const redirectUrl = inviteCode
        ? encodeURIComponent(
            router.pathname.replace('[inviteCode]', inviteCode as string)
          )
        : encodeURIComponent(router.asPath);
      router.push(`/student/login?redirect=${redirectUrl}`);
      return;
    }

    const attemptJoin = async () => {
      const response = await joinTeamExercise({
        inviteCode: inviteCode as string,
        classSessionId: currentClassSession as string,
      });

      if (response) {
        setSuccessData({
          inviteCode: response.invite_code,
          facilitatorName: response.facilitator_name,
        });
      }
    };

    setAttemptedJoin(true); // Prevent duplicate join attempts
    attemptJoin();
  }, [
    router.isReady,
    inviteCode,
    isAuthenticated,
    joinTeamExercise,
    attemptedJoin,
    router,
  ]);

  const handleJoinSuccess = (facilitatorName: string) => {
    setSuccessData({
      inviteCode: inviteCode as string,
      facilitatorName,
    });
  };

  return (
    <Container
      maxWidth='md'
      sx={{
        py: 4,
      }}
    >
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
        {t('join_team_exercise.title')}
      </Typography>
      <Divider sx={{ my: 6 }} />

      {/* Conditional Content */}
      {loading ? (
        <Box
          display='flex'
          justifyContent='center'
          alignItems='center'
          minHeight='30vh'
        >
          <CircularProgress />
        </Box>
      ) : successData ? (
        <Box mt={3}>
          <TeamMemberInstructions
            facilitatorName={successData.facilitatorName}
          />
        </Box>
      ) : (
        <TeamMemberJoin onJoinSuccess={handleJoinSuccess} />
      )}
    </Container>
  );
};

export default JoinTeamExercise;
