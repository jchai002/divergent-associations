import React, { useEffect, useState } from 'react';

import { Box, CircularProgress } from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { useRouter } from 'next/router';

import BulkCreateStudents from '~/components/BulkCreateStudents';
import CreateStudentSession from '~/components/CreateStudentSession';
import StudentDashboard from '~/components/StudentDashboard';
import { useAuth } from '~/contexts/AuthContext';
import { useNotification } from '~/contexts/NotificationContext';
import { useSession } from '~/contexts/SessionContext';

const StudentHomePage: React.FC = () => {
  const router = useRouter();
  const { inviteCode, bulk } = router.query; // Extract inviteCode and bulk params from the URL
  const theme = useTheme();
  const { isAuthenticated, user } = useAuth();
  const { setCurrentClassSession, setCurrentStudentSession } = useSession();
  const { notify } = useNotification();

  const [sessions, setSessions] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchSessions = async () => {
      if (!isAuthenticated) return;

      try {
        setLoading(true);
        if (user?.sessions) {
          setSessions(user.sessions);
        }
      } catch (error) {
        console.error('Error fetching student sessions:', error);
        notify('Error fetching student sessions', 'error');
      } finally {
        setLoading(false);
      }
    };

    fetchSessions();
  }, [isAuthenticated, user?.sessions, notify]);

  const handleSessionClick = ({
    studentSessionId,
    classSessionId,
  }: {
    studentSessionId: string;
    classSessionId: string;
  }) => {
    setCurrentClassSession(classSessionId);
    setCurrentStudentSession(studentSessionId);
    router.push(`/student/${studentSessionId}`);
  };

  if (!isAuthenticated) {
    return (
      <Box
        sx={{
          width: '100%',
          maxWidth: theme.additions.layout.formMaxWidth,
          margin: '0 auto',
          padding: theme.spacing(3),
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {inviteCode ? (
          bulk ? (
            <BulkCreateStudents inviteCode={inviteCode as string} />
          ) : (
            <CreateStudentSession inviteCode={inviteCode as string} />
          )
        ) : (
          <CircularProgress sx={{ margin: '100px auto' }} />
        )}
      </Box>
    );
  }

  if (loading) {
    return (
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          minHeight: '30vh',
        }}
      >
        <CircularProgress />
      </Box>
    );
  }

  return (
    <StudentDashboard sessions={sessions} onSessionClick={handleSessionClick} />
  );
};

export default StudentHomePage;
