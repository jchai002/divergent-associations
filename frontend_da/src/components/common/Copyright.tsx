import React from 'react';
import { Box, Typography } from '@mui/material';

const Copyright: React.FC = () => {
  const currentYear = new Date().getFullYear();

  return (
    <Box sx={{ mt: 6, textAlign: 'center', color: 'text.secondary' }}>
      <Typography variant='body2'>
        &copy; {currentYear} Created by Dawei Wang, Brian Uzzi, and Jerry Chai.
        All rights reserved.
      </Typography>
    </Box>
  );
};

export default Copyright;
