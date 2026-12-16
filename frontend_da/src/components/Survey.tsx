import React, { Dispatch, SetStateAction, useEffect, useState } from 'react';

import {
  Box,
  Typography,
  Button,
  Divider,
  Radio,
  RadioGroup,
  FormControlLabel,
  FormControl,
  CircularProgress,
} from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { useTranslation } from 'react-i18next';
import { Trans } from 'react-i18next';

import FormErrorText from './common/FormErrorText';

import { useSurvey } from '~/hooks/useSurvey';

interface SurveyProps {
  setSurveyCompleted: Dispatch<SetStateAction<boolean | null>>;
}

const Survey: React.FC<SurveyProps> = ({ setSurveyCompleted }) => {
  const { t } = useTranslation();
  const theme = useTheme();

  const { fetchSurveyQuestions, submitSurveyResponse, loading } = useSurvey();

  const [questions, setQuestions] = useState<any[]>([]);
  const [responses, setResponses] = useState<any>({});
  const [submitted, setSubmitted] = useState(false);
  const [errors, setErrors] = useState<{ [key: string]: boolean }>({});

  // Fetch survey questions on mount
  useEffect(() => {
    const fetchQuestions = async () => {
      try {
        const fetchedQuestions = await fetchSurveyQuestions();
        setQuestions(fetchedQuestions.questions || []);
      } catch (error) {
        console.error('Error fetching survey questions:', error);
      }
    };
    fetchQuestions();
  }, [fetchSurveyQuestions]);

  const handleInputChange = (questionKey: string, value: string | boolean) => {
    setResponses((prev: any) => ({ ...prev, [questionKey]: value }));
    setErrors((prev) => ({ ...prev, [questionKey]: false })); // Clear the error for the question
  };

  const handleSubmit = async () => {
    const newErrors: { [key: string]: boolean } = {};

    // Check for unanswered questions
    questions.forEach((question) => {
      if (!responses[question.key] && responses[question.key] !== false) {
        newErrors[question.key] = true;
      }
    });

    setErrors(newErrors);

    if (Object.keys(newErrors).length > 0) {
      // If there are errors, do not proceed with submission
      return;
    }

    try {
      await submitSurveyResponse(responses);
      setSubmitted(true);
    } catch (error) {
      console.error('Error submitting survey:', error);
    }
  };

  const goToExerciseList = () => {
    setSurveyCompleted(true);
  };

  if (loading && questions.length === 0) {
    return (
      <Box
        display='flex'
        justifyContent='center'
        alignItems='center'
        height='50vh'
      >
        <CircularProgress />
      </Box>
    );
  }

  if (submitted) {
    return (
      <Box
        sx={{
          maxWidth: 800,
          margin: '0 auto',
          padding: 3,
          textAlign: 'center',
        }}
      >
        <Typography
          variant='h4'
          sx={{
            color: 'primary.main',
            fontWeight: 'bold',
          }}
        >
          {t('survey.thank_you')}
        </Typography>
        <Divider sx={{ my: 6 }} />
        <Typography color='text.secondary' sx={{ mb: 4 }}>
          {t('survey.submission_acknowledgment')}
        </Typography>
        <Divider sx={{ my: 6 }} />
        <Button
          variant='contained'
          color='primary'
          onClick={goToExerciseList}
          sx={{
            minWidth: '150px',
            fontWeight: 'bold',
          }}
        >
          {t('survey.go_to_exercises')}
        </Button>
      </Box>
    );
  }

  return (
    <Box
      sx={{
        maxWidth: 800,
        margin: '0 auto',
        padding: 3,
        display: 'flex',
        flexDirection: 'column',
        gap: 4, // Add consistent spacing between sections
      }}
    >
      {/* Title */}
      <Typography
        variant='h4'
        sx={{
          color: 'primary.main',
          fontWeight: 'bold',
          textAlign: 'center',
          mb: 2,
        }}
      >
        {t('survey.title')}
      </Typography>

      <Divider sx={{ mb: 4 }} />

      {questions.map((question) => (
        <Box
          key={question.key}
          sx={{
            mb: 3, // Spacing between questions
            display: 'flex',
            flexDirection: 'column',
            gap: 2, // Spacing between the question and its inputs
          }}
        >
          <Typography
            sx={{
              color: errors[question.key] ? 'error.main' : 'text.primary',
              fontWeight: 600,
            }}
          >
            <Trans
              i18nKey={`survey.${question.key}.question`}
              components={{
                1: (
                  <strong
                    style={{
                      fontWeight: 800,
                      color: theme.palette.primary.main,
                    }}
                  />
                ),
              }}
            />
          </Typography>
          {question.type === 'choice' && (
            <FormControl error={errors[question.key]}>
              <RadioGroup
                onChange={(e) =>
                  handleInputChange(question.key, e.target.value)
                }
              >
                {question.options.map((option: [string, string]) => (
                  <FormControlLabel
                    key={option[0]}
                    value={option[0]}
                    control={<Radio />}
                    label={t(`survey.${question.key}.options.${option[0]}`)}
                  />
                ))}
              </RadioGroup>
            </FormControl>
          )}
          {question.type === 'boolean' && (
            <RadioGroup
              row
              onChange={(e) =>
                handleInputChange(question.key, e.target.value === 'true')
              }
            >
              <FormControlLabel
                value='true'
                control={<Radio />}
                label={t(`survey.${question.key}.options.true`)}
              />
              <FormControlLabel
                value='false'
                control={<Radio />}
                label={t(`survey.${question.key}.options.false`)}
              />
            </RadioGroup>
          )}
        </Box>
      ))}

      <Divider sx={{ my: 4 }} />

      <Button
        variant='contained'
        color='primary'
        onClick={handleSubmit}
        sx={{
          minWidth: '150px',
          alignSelf: 'center',
          fontWeight: 'bold',
        }}
        disabled={loading}
      >
        {t('survey.submit_button')}
      </Button>
      <FormErrorText errors={errors} />
    </Box>
  );
};

export default Survey;
