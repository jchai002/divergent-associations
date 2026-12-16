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
import { useTranslation } from 'react-i18next';

import { useAuth } from '~/contexts/AuthContext';
import { useNotification } from '~/contexts/NotificationContext';
import { useSession } from '~/contexts/SessionContext';
import { useGetUserDetails } from '~/hooks/useGetUserDetails';
import { useRegisterStudent } from '~/hooks/useRegisterStudent';
import { storeAuth } from '~/utils/api';
import { ERROR } from '~/utils/constants';
import saveUserToLocalStorage from '~/utils/saveUserToLocalStorage';

interface CreateStudentSessionProps {
  inviteCode: string;
}

const CreateStudentSession: React.FC<CreateStudentSessionProps> = ({
  inviteCode,
}) => {
  const { t } = useTranslation();
  const theme = useTheme();
  const { setUser, setIsAuthenticated } = useAuth();
  const { setCurrentClassSession } = useSession();
  // const [firstName, setFirstName] = useState('');
  // const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const { notify } = useNotification();
  const { getUserDetails } = useGetUserDetails();

  const { registerStudent, loading } = useRegisterStudent();

  const isValidEmail = (email: string) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const firstName = 'DefaultFirstName';
  const lastName = 'DefaultLastName';

  const isValidPassword = (password: string) => password.length >= 6;

  const handleSubmit = async () => {
    if (!isValidEmail(email)) {
      notify(t('join_class_session.invalid_email'), ERROR);
      return;
    }

    if (!isValidPassword(password)) {
      notify(t('join_class_session.invalid_password'), ERROR);
      return;
    }

    const response = await registerStudent({
      inviteCode,
      firstName,
      lastName,
      email,
      password,
    });

    if (response) {
      storeAuth(response?.access, response?.refresh);
      const joinedSession = response.sessions?.find((session: {
        class_session: { invite_code: string; id: number };
      }) => session.class_session.invite_code === inviteCode);
      if (joinedSession) setCurrentClassSession(String(joinedSession.class_session.id));
      const userDetails = await getUserDetails();
      saveUserToLocalStorage(userDetails, setUser);
      setIsAuthenticated(true);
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
        {t('join_class_session.title')}
      </Typography>

      <Divider sx={{ my: theme.spacing(6) }} />

      {/* Email and Password Fields */}
      <TextField
        label={t('join_class_session.email')}
        type='email'
        variant='outlined'
        fullWidth
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />

      <Divider sx={{ my: theme.spacing(6) }} />

      <TextField label={t('join_class_session.password')} type='password'
        autoComplete='current-password' fullWidth value={password}
        onChange={(e) => setPassword(e.target.value)} />

      {/* Submit Button */}
      <Button
        variant='contained'
        color='primary'
        onClick={handleSubmit}
        disabled={loading}
        sx={{
          padding: theme.spacing(2),
          fontWeight: 'bold',
          width: '100%',
          minWidth: theme.additions.layout.buttonMinWidth,
          alignSelf: 'center',
        }}
      >
        {loading ? (
          <CircularProgress size={24} color='inherit' />
        ) : (
          t('join_class_session.start_button')
        )}
      </Button>
    </Box>
  );
};

export default CreateStudentSession;
