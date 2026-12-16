import React, { useState, useEffect } from 'react';

import {
  Typography,
  TextField,
  Button,
  Box,
  Divider,
  Link,
  CircularProgress,
} from '@mui/material';
import { useTheme } from '@mui/material/styles'; // Corrected to use MUI's theme hook
import { useRouter } from 'next/router';
import { useTranslation, Trans } from 'react-i18next';

import SiteTitle from './SiteTitle';

import { useAuth } from '~/contexts/AuthContext';
import { useNotification } from '~/contexts/NotificationContext';
import { useSession } from '~/contexts/SessionContext';
import { useGetUserDetails } from '~/hooks/useGetUserDetails';
import { useRegisterStudent } from '~/hooks/useRegisterStudent';
import { storeAuth } from '~/utils/api';
import { ROLES } from '~/utils/constants';
import saveUserToLocalStorage from '~/utils/saveUserToLocalStorage';

interface LoginProps {
  role: string;
  prefillEmail?: string;
}

const CustomInput: React.FC<{
  label: string;
  type: string;
  role: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  bottomLink?: React.ReactNode; // Optional link or additional component below the input
}> = ({ label, type, value, role, onChange, bottomLink }) => {
  const theme = useTheme();
  return (
    <Box sx={{ width: '100%' }}>
      <TextField
        label={label}
        type={type}
        variant='outlined'
        fullWidth
        value={value}
        onChange={onChange}
        sx={{
          '& .MuiOutlinedInput-root': {
            '&.Mui-focused fieldset': {
              borderColor:
                role === ROLES.STUDENT
                  ? theme.palette.primary.main
                  : theme.palette.secondary.main, // Change focus border color to secondary
            },
          },
        }}
      />
      {bottomLink && (
        <Box
          sx={{
            marginTop: theme.spacing(1), // Adjust spacing below the input
          }}
        >
          {bottomLink}
        </Box>
      )}
    </Box>
  );
};

const Login: React.FC<LoginProps> = ({ role, prefillEmail }) => {
  const { t } = useTranslation();
  const router = useRouter();
  const theme = useTheme();
  const { login } = useAuth();
  const { registerStudent } = useRegisterStudent();
  const { setUser, setIsAuthenticated } = useAuth();
  const { setCurrentClassSession, setCurrentStudentSession } = useSession();
  const { getUserDetails } = useGetUserDetails();
  const { notify } = useNotification();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const { redirect } = router.query;

  const isValidEmail = (email: string) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  useEffect(() => {
    if (prefillEmail) {
      setEmail(prefillEmail);
    }
  }, [prefillEmail]);

  const handleStudentLogin = async () => {
    if (!isValidEmail(email)) {
      notify(t('login.invalid_email'), 'error');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await registerStudent({
        email,
        inviteCode,
        firstName: 'DefaultFirstName', // hardcode
        lastName: 'DefaultLastName', // hardcode
        password,
      });

      if (response) {
        storeAuth(response?.access, response?.refresh);
        const joinedSession = response.sessions?.find((session: {
          class_session: { invite_code: string; id: number };
          student_session: { id: string };
        }) => session.class_session.invite_code === inviteCode);
        if (joinedSession) {
          setCurrentClassSession(String(joinedSession.class_session.id));
          setCurrentStudentSession(joinedSession.student_session.id);
        }
        const userDetails = await getUserDetails();
        saveUserToLocalStorage(userDetails, setUser);
        setIsAuthenticated(true);

        if (joinedSession) {
          router.push(`/student/${joinedSession.student_session.id}`);
        } else {
          router.push('/student');
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : t('login.unknown_error'));
    } finally {
      setLoading(false);
    }
  };

  const handleInstructorLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');


    try {
      await login({ email, password });
      if (redirect) {
        const redirectUrl = Array.isArray(redirect) ? redirect[0] : redirect;
        router.push(redirectUrl);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : t('login.unknown_error'));
    } finally {
      setLoading(false);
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
      {/* Title */}
      <SiteTitle />

      {/* Divider below title */}
      <Divider sx={{ my: theme.spacing(6) }} />
      <Box
        width={300}
        display='flex'
        flexDirection='column'
        alignItems='center'
        gap={6}
        margin='auto'
      >
        <Typography
          variant='h5'
          component='h5'
          gutterBottom
          color={role === ROLES.STUDENT ? 'primary' : 'secondary'}
        >
          {t(`login.${role}.title`)}
        </Typography>

        {/* Email Input */}
        {!prefillEmail && (
        <CustomInput
          label={t('login.email_username_label')}
          type='email'
          value={email}
          role={role}
          onChange={(e) => setEmail(e.target.value)}
        />
        )}

        {role === ROLES.STUDENT && (
          <CustomInput label={t('login.password_label')} type='password'
            value={password} role={role} onChange={(e) => setPassword(e.target.value)} />
        )}
        {/* Role-specific Inputs */}
        {role === ROLES.STUDENT ? (
          // Student-specific input: Invite Code
          <CustomInput
            label={t('login.invite_code_label')}
            type='text'
            value={inviteCode}
            role={role}
            onChange={(e) => setInviteCode(e.target.value)}
          />
        ) : (
          // Instructor-specific input: Password
          <CustomInput
            label={t('login.password_label')}
            type='password'
            value={password}
            role={role}
            onChange={(e) => setPassword(e.target.value)}
            bottomLink={
              <Link
                href='/user/forgot-password'
                underline='hover'
                color='text.secondary'
                sx={{ fontSize: theme.typography.body2.fontSize }}
              >
                {t('login.forgot_password')}
              </Link>
            }
          />
        )}

        {error && <div style={{ color: 'red' }}>{error}</div>}

        <Button
          variant='contained'
          color={role === ROLES.STUDENT ? 'primary' : 'secondary'}
          onClick={
            role === ROLES.STUDENT ? handleStudentLogin : handleInstructorLogin
          }
          sx={{
            padding: theme.spacing(2),
            fontWeight: 'bold',
            alignSelf: 'center',
            width: '300px',
          }}
          disabled={loading}
        >
          {loading ? <CircularProgress size={24} /> : t('login.button')}
        </Button>
      </Box>
      <Typography variant='body2' component='p' gutterBottom>
        <Trans
          i18nKey={`login.${role}.no_account`}
          components={{
            1: (
              <a
                href='/instructor/create'
                style={{ color: 'inherit', textDecoration: 'underline' }}
              />
            ),
          }}
        />
      </Typography>
    </Box>
  );
};

export default Login;
