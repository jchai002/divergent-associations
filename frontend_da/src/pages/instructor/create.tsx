import React, { useState } from 'react';
import {
  Typography,
  TextField,
  Button,
  Box,
  CircularProgress,
  Divider,
} from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { useRouter } from 'next/router';
import { useTranslation } from 'react-i18next';
import { useRegisterInstructor } from '~/hooks/useRegisterInstructor';
import { useNotification } from '~/contexts/NotificationContext';
import { storeAuth } from '~/utils/api';
import saveUserToLocalStorage from '~/utils/saveUserToLocalStorage';
import { useAuth } from '~/contexts/AuthContext';
import { useGetUserDetails } from '~/hooks/useGetUserDetails';

const CreateInstructor: React.FC = () => {
  const { t } = useTranslation();
  const theme = useTheme();
  const router = useRouter();
  const { notify } = useNotification();
  const { setUser, setIsAuthenticated } = useAuth();
  const authorizationCode = router.query.auth_code as string; // Get `auth` from the query string
  const { registerInstructor, loading: registerLoading } =
    useRegisterInstructor();
  const { getUserDetails, loading: userDetailsLoading } = useGetUserDetails();

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const isValidEmail = (email: string) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const isValidPassword = (password: string) => password.length >= 6;

  const handleSubmit = async () => {
    if (!isValidEmail(email)) {
      notify(t('instructor_create.invalid_email'), 'error');
      return;
    }

    if (!isValidPassword(password)) {
      notify(t('instructor_create.invalid_password'), 'error');
      return;
    }

    const response = await registerInstructor({
      authorizationCode,
      firstName,
      lastName,
      email,
      password,
    });

    if (response) {
      storeAuth(response.access, response.refresh);

      // Fetch user details
      const userDetails = await getUserDetails();

      if (userDetails) {
        saveUserToLocalStorage(userDetails, setUser);
        setIsAuthenticated(true);
        router.push('/instructor');
      }
    }
  };


  return (
    <Box
      sx={{
        width: '100%',
        maxWidth: theme.additions.layout.formMaxWidth,
        margin: '0 auto',
        display: 'flex',
        flexDirection: 'column',
        gap: theme.spacing(3),
        padding: theme.spacing(3),
      }}
    >
      <Typography
        variant='h4'
        component='h2'
        gutterBottom
        sx={{ color: 'primary.main', fontWeight: 'bold' }}
      >
        {t('instructor_create.title')}
      </Typography>

      <Divider sx={{ my: theme.spacing(6) }} />

      {/* Name Fields */}
      <Box
        sx={{
          display: 'flex',
          flexDirection: { xs: 'column', md: 'row' },
          gap: theme.spacing(3),
        }}
      >
        <TextField
          label={t('instructor_create.first_name')}
          variant='outlined'
          fullWidth
          value={firstName}
          onChange={(e) => setFirstName(e.target.value)}
        />
        <TextField
          label={t('instructor_create.last_name')}
          variant='outlined'
          fullWidth
          value={lastName}
          onChange={(e) => setLastName(e.target.value)}
        />
      </Box>

      {/* Email and Password Fields */}
      <TextField
        label={t('instructor_create.email')}
        type='email'
        variant='outlined'
        fullWidth
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />
      <TextField
        label={t('instructor_create.password')}
        type='password'
        variant='outlined'
        fullWidth
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />

      <Divider sx={{ my: theme.spacing(6) }} />

      {/* Submit Button */}
      <Button
        variant='contained'
        color='primary'
        onClick={handleSubmit}
        disabled={registerLoading || userDetailsLoading}
        sx={{
          padding: theme.spacing(2),
          fontWeight: 'bold',
          width: '100%',
          minWidth: theme.additions.layout.buttonMinWidth,
          alignSelf: 'center',
        }}
      >
        {registerLoading || userDetailsLoading ? (
          <CircularProgress size={24} color='inherit' />
        ) : (
          t('instructor_create.submit_button')
        )}
      </Button>
    </Box>
  );
};

export default CreateInstructor;
