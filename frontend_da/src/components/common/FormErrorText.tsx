import React from 'react';
import { Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';

interface FormErrorTextProps {
  errors: { [key: string]: boolean };
}

const FormErrorText: React.FC<FormErrorTextProps> = ({ errors }) => {
  const { t } = useTranslation();

  // Check if any error is true
  const hasErrors = Object.values(errors).some((error) => error);

  if (!hasErrors) {
    return null; // Don't render anything if there are no errors
  }

  return (
    <Typography
      variant='body2'
      sx={{ color: 'error.main', mt: 1, textAlign: 'center' }}
    >
      {t('form.fill_required_fields_error')}
    </Typography>
  );
};

export default FormErrorText;
