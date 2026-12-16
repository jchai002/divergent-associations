import React, { useState } from 'react';
import { Typography, TextField, Button, Box, Divider } from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { usePassword } from '~/hooks/usePassword';
import SiteTitle from './SiteTitle';
import { useTranslation } from 'react-i18next';

const ForgotPassword: React.FC = () => {
  const { t } = useTranslation();
  const theme = useTheme();
  const { forgotPassword, loading } = usePassword();
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await forgotPassword(email);
      setMessage('Check your email for the reset link.');
    } catch (error) {
      setMessage('Failed to send reset email. Please try again.');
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
          {t('login.forgot_password')}
        </Typography>
        <TextField
          label='Email'
          type='email'
          variant='outlined'
          fullWidth
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          sx={{
            '& .MuiOutlinedInput-root': {
              '&.Mui-focused fieldset': {
                borderColor: theme.palette.secondary.main,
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
          {loading ? 'Sending...' : 'Send Reset Link'}
        </Button>
      </Box>
      {message && <Typography variant='body2'>{message}</Typography>}
    </Box>
  );
};

export default ForgotPassword;
