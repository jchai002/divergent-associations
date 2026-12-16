import React from 'react';
import { Box, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';

const SiteTitle: React.FC = () => {
  const { t } = useTranslation();

  return (
    <>
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center', // Align items vertically
          justifyContent: 'center', // Center content horizontally
          gap: '12px', // Add spacing between image and text
          my: 2,
        }}
      >

        <img
          src='/da-logo.svg'
          alt={t('layout.logo_alt')}
          style={{ width: '42px', height: '42px' }}
        />
        <Typography
          variant='h4'
          gutterBottom
          sx={{
            color: 'primary.main',
            fontWeight: 'bold',
          }}
        >
          {t('site.title')}
        </Typography>
      </Box>
      <Typography variant='h6' textAlign='center'>
        {t('site.subtitle')}
      </Typography>
    </>
  );
};

export default SiteTitle;
