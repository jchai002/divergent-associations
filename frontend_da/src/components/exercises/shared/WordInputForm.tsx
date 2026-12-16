import React, { useState, useEffect } from 'react';

import {
  Box,
  TextField,
  Button,
  Divider,
  Typography,
  Alert,
  CircularProgress,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions,
} from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@mui/material/styles';

import { validateWordAPI } from '~/utils/api';

interface WordInputFormProps {
  words: string[];
  onChange: (index: number, value: string) => void;
  onSubmit: (e: React.FormEvent, timeUsed?: number) => void;
}

const WordInputForm: React.FC<WordInputFormProps> = ({
  words,
  onChange,
  onSubmit,
}) => {
  const theme = useTheme();
  const { t } = useTranslation();

  const [validationResults, setValidationResults] = useState<boolean[]>(
    Array(10).fill(true)
  );
  const [timer, setTimer] = useState(4 * 60); // 4 minutes in seconds
  const [editingDisabled, setEditingDisabled] = useState(false);
  const [alertMessage, setAlertMessage] = useState<string | null>(null);
  const [isValidating, setIsValidating] = useState(false);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [pendingEvent, setPendingEvent] = useState<React.FormEvent | null>(null);
  const usetime = (timeInSeconds: number) => {
    return 4 * 60 - timer;
  };
  useEffect(() => {
    const countdown = setInterval(() => {
      setTimer((prev) => {
        if (prev > 0) {
          return prev - 1;
        } else {
          clearInterval(countdown);
          setEditingDisabled(true);
          return 0;
        }
      });
    }, 1000);

    return () => clearInterval(countdown);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editingDisabled) return;

    // Store the event and show confirmation dialog
    setPendingEvent(e);
    setShowConfirmDialog(true);
  };

  const handleConfirmSubmit = async () => {
    setShowConfirmDialog(false);
    setIsValidating(true);
    setAlertMessage(null);

    try {
      // Process words to lowercase and trim
      const processedWords = words.map((word) => word.trim().toLowerCase());

      // Update words array with processed values
      processedWords.forEach((word, index) => {
        onChange(index, word);
      });

      // Check for empty fields
      if (processedWords.some((word) => !word)) {
        setAlertMessage(t('word_input_form.fill_all_fields_error'));
        setIsValidating(false);
        return;
      }

      // Check for duplicates
      const duplicates = processedWords.filter(
        (word, index) => processedWords.indexOf(word) !== index
      );

      if (duplicates.length > 0) {
        setAlertMessage(t('word_input_form.duplicate_error'));
        setIsValidating(false);
        return;
      }

      // Initialize a new validation results array
      const newValidationResults = [...validationResults];
      let hasValidationErrors = false;

      // Validate each word
      const validationPromises = processedWords.map(async (word, index) => {
        try {
          const response = await validateWordAPI({ word });
          newValidationResults[index] = response.valid;
          if (!response.valid) {
            hasValidationErrors = true;
          }
        } catch (error) {
          console.error(`Error validating word at index ${index}:`, error);
          newValidationResults[index] = false;
          hasValidationErrors = true;
        }
      });

      // Wait for all validations to complete
      await Promise.all(validationPromises);

      // Update validation results state
      setValidationResults(newValidationResults);

      // If any validation failed, show error and return
      if (hasValidationErrors) {
        setAlertMessage(t('word_input_form.fix_errors'));
        setIsValidating(false);
        return;
      }

      // All validations passed, proceed with form submission
      if (pendingEvent) {
        onSubmit(pendingEvent, usetime(timer));
      }
    } catch (error) {
      console.error('Error during form submission:', error);
      setAlertMessage(t('word_input_form.validation_error'));
    } finally {
      setIsValidating(false);
    }
  };

  const handleCancelSubmit = () => {
    setShowConfirmDialog(false);
    setPendingEvent(null);
  };

  const paddedWords = [...words, ...Array(10 - words.length).fill('')].slice(
    0,
    10
  );

  const formatTime = (timeInSeconds: number) => {
    const minutes = Math.floor(timeInSeconds / 60);
    const seconds = timeInSeconds % 60;
    return `${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;
  };

  return (
    <Box
      component='form'
      onSubmit={handleSubmit}
      sx={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 5,
        width: '100%',
        mx: 'auto',
        maxWidth: theme.additions.layout.formMaxWidth,
      }}
    >
      <Typography
        variant='h6'
        sx={{
          mb: 2,
          color: editingDisabled
            ? theme.palette.error.main
            : theme.palette.text.primary,
          textAlign: 'center',
          fontWeight: 'bold',
        }}
      >
        {editingDisabled ? (
          t('word_input_form.timer_expired')
        ) : (
          <>
            {t('word_input_form.timer', { time: '' })}{' '}
            <Box
              component='span'
              sx={{
                color: theme.palette.primary.main,
              }}
            >
              {formatTime(timer)}
            </Box>
          </>
        )}
      </Typography>

      {/* Alert Message */}
      {alertMessage && (
        <Alert severity='error' sx={{ width: '100%' }}>
          {alertMessage}
        </Alert>
      )}

      <Box
        display='grid'
        gridTemplateColumns={{ xs: '1fr', sm: '1fr', md: 'repeat(2, 1fr)' }}
        gap={3}
        width='100%'
      >
        {paddedWords.map((word, index) => (
          <Box key={index} display='flex' flexDirection='column' gap={1}>
            <TextField
              label={t('word_input_form.word_label', { number: index + 1 })}
              value={word}
              onChange={(e) => onChange(index, e.target.value)}
              variant='outlined'
              fullWidth
              disabled={editingDisabled}
              error={!validationResults[index]}
              helperText={
                !validationResults[index] &&
                t('word_input_form.validation_error')
              }
            />
          </Box>
        ))}
      </Box>

      <Divider sx={{ my: 6, width: '100%' }} />

      <Button
        type='submit'
        variant='contained'
        color='primary'
        disabled={isValidating || editingDisabled}
        sx={{ minWidth: theme.additions.layout.buttonMinWidth }}
      >
        {isValidating ? (
          <CircularProgress size={24} />
        ) : (
          t('word_input_form.submit_button')
        )}
      </Button>

      {/* Confirmation Dialog */}
      <Dialog
        open={showConfirmDialog}
        onClose={handleCancelSubmit}
        aria-labelledby='confirm-dialog-title'
        aria-describedby='confirm-dialog-description'
      >
        <DialogTitle id='confirm-dialog-title'>
          {t('word_input_form.confirm_submit_title', { defaultValue: 'Confirm Submission' })}
        </DialogTitle>
        <DialogContent>
          <DialogContentText id='confirm-dialog-description'>
            {t('word_input_form.confirm_submit_message', {
              defaultValue: 'Are you sure you want to submit your answers? This action cannot be undone.',
            })}
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCancelSubmit} color='secondary'>
            {t('word_input_form.cancel', { defaultValue: 'Cancel' })}
          </Button>
          <Button onClick={handleConfirmSubmit} color='primary' variant='contained' autoFocus>
            {t('word_input_form.confirm', { defaultValue: 'Confirm' })}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default WordInputForm;
