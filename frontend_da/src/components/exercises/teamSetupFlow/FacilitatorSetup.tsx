import React, { useState, useEffect } from 'react';
import config from '~/config';
import { Box, Typography, CircularProgress, Paper } from '@mui/material';
import LinkSharer from '~/components/common/LinkSharer';
import { useGenerateInviteCode } from '~/hooks/useGenerateInviteCode';
import { useTranslation } from 'react-i18next';

interface FacilitatorSetupProps {
  exerciseId: string;
  onSetupComplete: () => void;
}

const FacilitatorSetup: React.FC<FacilitatorSetupProps> = ({ exerciseId }) => {
  const { t } = useTranslation();
  const [inviteCode, setInviteCode] = useState<string | null>(null);
  const { generateInviteCode, loading } = useGenerateInviteCode();

  useEffect(() => {
    const fetchInviteCode = async () => {
      const { invite_code } = await generateInviteCode({ exerciseId });
      setInviteCode(invite_code);
    };
    fetchInviteCode();
  }, [exerciseId]);

  const joinUrl = `${config.NEXT_PUBLIC_BASE_URL}/exercise/join/${inviteCode}`;

  return (
    <Box
      sx={{
        textAlign: 'center',
        padding: 3,
        maxWidth: 800,
        margin: '0 auto',
      }}
    >
      {loading ? (
        <CircularProgress />
      ) : (
        <>
          <Typography
            variant='body1'
            sx={{
              color: 'text.secondary',
              marginBottom: 2,
            }}
          >
            {t('facilitator_setup.share_code_message')}
          </Typography>

          {inviteCode && (

              <Paper
                elevation={3}
                sx={{
                  padding: 2,
                  borderRadius: 1,
                  marginBottom: 2,
                  backgroundColor: 'background.default',
                }}
              >
                <Typography
                  variant='h6'
                  component='p'
                  sx={{
                    color: 'primary.main',
                    fontWeight: 'bold',
                  }}
                >
                  {t('facilitator_setup.invite_code')}{' '}
                  <strong>{inviteCode}</strong>
                </Typography>
              </Paper>

          )}
        </>
      )}
    </Box>
  );
};

export default FacilitatorSetup;
