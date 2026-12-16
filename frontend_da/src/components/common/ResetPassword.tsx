import React, { useState } from 'react';
import { Typography, TextField, Button, Box, Divider } from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { usePassword } from '~/hooks/usePassword';
import SiteTitle from './SiteTitle';
import { useTranslation } from 'react-i18next';

interface ResetPasswordProps {
  uidb64: string;
  token: string;
}

const ResetPassword: React.FC<ResetPasswordProps> = ({ uidb64, token }) => {
  const { t } = useTranslation();
  const theme = useTheme();
  const { resetPassword, loading } = usePassword();
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [message, setMessage] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      setMessage('Passwords do not match.');
      return;
    }
    try {
      await resetPassword(uidb64, token, newPassword);
      setMessage('Password reset successfully. You can now log in.');
    } catch (error) {
      setMessage('Failed to reset password. Please try again.');
    }
  };

  return (
    <Box
      sx={{
        maxWidth: theme.additions.layout.formMaxWidth,
        margin: '0 auto',
        padding: theme.spacing(3),
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: theme.spacing(3),
        backgroundColor: theme.palette.background.default,
      }}
    >
      <SiteTitle />
      <Divider sx={{ my: theme.spacing(6) }} />
      <Box
        width={300}
        display='flex'
        flexDirection='column'
        alignItems='center'
        gap={6}
        margin='auto'
      >
        <Typography variant='h5' component='h5' gutterBottom color='primary'>
          {t('login.reset_password')}
        </Typography>
        <TextField
          label={t('login.new_password_label')}
          type='password'
          variant='outlined'
          fullWidth
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          required
          sx={{
            '& .MuiOutlinedInput-root': {
              '&.Mui-focused fieldset': {
                borderColor: theme.palette.primary.main,
              },
            },
          }}
        />
        <TextField
          label={t('login.confirm_password_label')}
          type='password'
          variant='outlined'
          fullWidth
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          required
          sx={{
            '& .MuiOutlinedInput-root': {
              '&.Mui-focused fieldset': {
                borderColor: theme.palette.primary.main,
              },
            },
          }}
        />
        <Button
          variant='contained'
          color='primary'
          onClick={handleSubmit}
          sx={{
            padding: theme.spacing(2),
            fontWeight: 'bold',
            alignSelf: 'center',
            width: '300px',
          }}
          disabled={loading}
        >
          {loading ? t('login.resetting') : t('login.reset_password_button')}
        </Button>
      </Box>
      {message && <Typography variant='body2'>{message}</Typography>}
    </Box>
  );
};

export default ResetPassword;
