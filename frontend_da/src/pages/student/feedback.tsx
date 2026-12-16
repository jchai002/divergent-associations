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
  TextField,
} from '@mui/material';
import { useRouter } from 'next/router';
import { useTranslation } from 'react-i18next';

import FormErrorText from '~/components/common/FormErrorText';
import { useFeedback } from '~/hooks/useFeedback';

interface FeedbackProps {
  setFeedbackCompleted: Dispatch<SetStateAction<boolean | null>>;
}

type FeedbackResponseType = {
  most_favorite_exercise: string;
  most_favorite_reason?: string; // Optional
  least_favorite_exercise: string;
  least_favorite_reason?: string; // Optional
  ai_liking: string;
  ai_liking_reason?: string; // Optional
  satisfaction: string;
  relevance: string;
  interest: string;
  recommendation: string;
  instruction_clarity: string;
  platform_simplicity: string;
  platform_smoothness: string;
  platform_speed: string;
  sitting_with_friends?: boolean;
  additional_comments?: string; // Optional
};

interface FeedbackQuestion {
  key: keyof FeedbackResponseType; // Matches FeedbackResponseType keys
  type: 'choice' | 'text' | 'boolean';
  options?: [string, string][]; // Only for 'choice' type questions
}

const FeedbackPage: React.FC<FeedbackProps> = () => {
  const { t } = useTranslation();
  const { fetchFeedbackQuestions, submitFeedbackResponse, loading } =
    useFeedback();
  const router = useRouter();

  const [questions, setQuestions] = useState<FeedbackQuestion[]>([]);
  const [responses, setResponses] = useState<Partial<FeedbackResponseType>>({});
  const [submitted, setSubmitted] = useState(false);
  const [errors, setErrors] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const fetchQuestions = async () => {
      try {
        const fetchedQuestions = await fetchFeedbackQuestions();
        setQuestions(fetchedQuestions.questions || []);
      } catch (error) {
        console.error('Error fetching feedback questions:', error);
      }
    };
    fetchQuestions();
  }, [fetchFeedbackQuestions]);

  const handleInputChange = (
    key: keyof FeedbackResponseType,
    value: string | boolean
  ) => {
    setResponses((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: false })); // Clear error for the field
  };

  const validateResponses = () => {
    const newErrors: Record<string, boolean> = {};

    questions.forEach((question) => {
      // Validate only required questions (radio/choice questions)
      if (question.type === 'choice' && !responses[question.key]) {
        newErrors[question.key] = true;
      }
    });

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validateResponses()) return;

    try {
      // Submit the form with complete responses
      await submitFeedbackResponse(responses as FeedbackResponseType);
      setSubmitted(true);
    } catch (error) {
      console.error('Error submitting feedback:', error);
    }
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
          {t('feedback.thank_you')}
        </Typography>
        <Divider sx={{ my: 6 }} />
        <Typography color='text.secondary' sx={{ mb: 4 }}>
          {t('feedback.submission_acknowledgment')}
        </Typography>
        <Divider sx={{ my: 6 }} />
        <Button
          variant='contained'
          color='primary'
          onClick={() => {
            router.push('/');
          }}
          sx={{
            minWidth: '150px',
            fontWeight: 'bold',
          }}
        >
          {t('feedback.go_home')}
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
        gap: 4,
      }}
    >
      <Typography
        variant='h4'
        sx={{
          color: 'primary.main',
          fontWeight: 'bold',
          textAlign: 'center',
          mb: 2,
        }}
      >
        {t('feedback.title')}
      </Typography>
      <Typography variant='body2' sx={{ color: 'text.secondary', mt: 1 }}>
        {t('feedback.subtitle')}
      </Typography>

      <Divider sx={{ mb: 4 }} />

      {questions.map((question) => (
        <FeedbackQuestion
          key={question.key}
          question={question}
          value={String(responses[question.key] || '')}
          error={errors[question.key]}
          onChange={handleInputChange}
        />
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
        {t('feedback.submit_button')}
      </Button>
      <FormErrorText errors={errors} />
    </Box>
  );
};

interface FeedbackQuestionProps {
  question: FeedbackQuestion;
  value: string;
  error: boolean | undefined;
  onChange: (key: keyof FeedbackResponseType, value: string | boolean) => void;
}

const FeedbackQuestion: React.FC<FeedbackQuestionProps> = ({
  question,
  value,
  error,
  onChange,
}) => {
  const { t } = useTranslation();

  return (
    <Box
      sx={{
        mb: 3,
        display: 'flex',
        flexDirection: 'column',
        gap: 2,
      }}
    >
      <Typography
        sx={{
          color: error ? 'error.main' : 'text.primary',
          fontWeight: 600,
        }}
      >
        {t(`feedback.${question.key}.question`)}
      </Typography>
      {question.type === 'choice' && (
        <FormControl error={error}>
          <RadioGroup
            value={value}
            onChange={(e) => onChange(question.key, e.target.value)}
          >
            {question.options?.map(
              ([optionValue, optionLabel]: [string, string]) => (
                <FormControlLabel
                  key={optionValue}
                  value={optionValue}
                  control={<Radio />}
                  label={t(`feedback.${question.key}.options.${optionValue}`)}
                />
              )
            )}
          </RadioGroup>
        </FormControl>
      )}
      {question.type === 'boolean' && (
        <RadioGroup
          row
          value={value}
          onChange={(e) => onChange(question.key, e.target.value === 'true')}
        >
          <FormControlLabel
            value='true'
            control={<Radio />}
            label={t(`feedback.${question.key}.options.true`)}
          />
          <FormControlLabel
            value='false'
            control={<Radio />}
            label={t(`feedback.${question.key}.options.false`)}
          />
        </RadioGroup>
      )}
      {question.type === 'text' && (
        <TextField
          multiline
          rows={2}
          fullWidth
          value={value}
          error={error}
          onChange={(e) => onChange(question.key, e.target.value)}
        />
      )}
    </Box>
  );
};

export default FeedbackPage;
