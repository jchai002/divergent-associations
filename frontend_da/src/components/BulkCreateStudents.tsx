import React, { useState } from 'react';

import {
  Button,
  Box,
  Typography,
  CircularProgress,
  Alert,
  TextField,
} from '@mui/material';

import { useRegisterStudent } from '~/hooks/useRegisterStudent';

interface BulkCreateStudentsProps {
  inviteCode: string;
}

const BulkCreateStudents: React.FC<BulkCreateStudentsProps> = ({
  inviteCode,
}) => {
  const [loading, setLoading] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [password, setPassword] = useState('');
  const [prefix, setPrefix] = useState('student');
  const [maxAccounts, setMaxAccounts] = useState(100);
  const { registerStudent } = useRegisterStudent();

  const handleBulkCreate = async () => {
    setLoading(true);
    setCompleted(false); // Reset completion state when a new creation process starts

    for (let i = 1; i <= maxAccounts; i++) {
      const email = `${prefix}${i}@test.com`;
      const firstName = 'Test';
      const lastName = `${prefix}${i}`;

      await registerStudent({
        inviteCode,
        firstName,
        lastName,
        email,
        password,
        isTestAccount: true,
      });

      // Wait for 200ms before creating the next student account
      await new Promise((resolve) => setTimeout(resolve, 200));
    }
    setLoading(false);
    setCompleted(true);
  };

  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 2,
        p: 2,
      }}
    >
      <Typography variant='h6'>Bulk Create Student Accounts</Typography>

      <TextField label='Test account password (at least 6 characters)' type='password'
        value={password} onChange={(e) => setPassword(e.target.value)} />

      <TextField
        label='Prefix'
        value={prefix}
        onChange={(e) => setPrefix(e.target.value)}
        sx={{ width: 200 }}
      />

      <TextField
        label='Max Accounts'
        type='number'
        value={maxAccounts}
        onChange={(e) => setMaxAccounts(Number(e.target.value))}
        sx={{ width: 200 }}
        inputProps={{ min: 1, max: 500 }}
      />

      <Button
        variant='contained'
        color='primary'
        onClick={handleBulkCreate}
        disabled={loading || password.length < 6}
        sx={{ width: 200, height: 50 }}
      >
        {loading ? (
          <CircularProgress size={24} color='inherit' />
        ) : (
          'Create Accounts'
        )}
      </Button>

      {completed && (
        <Alert severity='success'>
          {maxAccounts} student accounts have been created successfully!
        </Alert>
      )}
    </Box>
  );
};

export default BulkCreateStudents;
