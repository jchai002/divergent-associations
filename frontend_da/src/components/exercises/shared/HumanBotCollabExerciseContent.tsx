import React, { useState } from 'react';

import {
  Box,
  CircularProgress,
  Button,
  Divider,
  Typography,
} from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@mui/material/styles';

import DynamicOptionsForm from './DynamicOptionsForm';
import WordInputForm from './WordInputForm';
import WordListDisplay from './WordListDisplay';

import ResultCharts from '~/components/exercises/shared/ResultCharts';
import { useGetMachineDataWords } from '~/hooks/useGetMachineDataWords';
import { useSubmitExercise } from '~/hooks/useSubmitExercise';
import { ExerciseProps } from '~/interfaces/ExerciseInterfaces';

interface HumanBotCollabExerciseContentProps extends ExerciseProps {
  canEditWords: boolean;
  omitFormFields?: string[]; // Optional prop to omit fields in DynamicOptionsForm
}

const HumanBotCollabExerciseContent: React.FC<
  HumanBotCollabExerciseContentProps
> = ({ id, canEditWords, omitFormFields = [] }) => {
  const { t } = useTranslation();
  const [words, setWords] = useState<string[]>([]);
  const [score, setScore] = useState<number | null>(null);
  const [matrix, setMatrix] = useState<[number, number, number][]>([]);
  const [showWordForm, setShowWordForm] = useState<boolean>(false);
  const { getMachineDataWords, loading: getWordsLoading } =
    useGetMachineDataWords();
  const { submitExercise, loading: submitExerciseLoading } =
    useSubmitExercise();
  const theme = useTheme();

  const fetchWords = async (options: {
    modelName: string;
    promptName?: string;
    promptTask?: string;
    temperature?: number;
    exerciseId: string;
  }) => {
    const response = await getMachineDataWords({
      modelName: options.modelName,
      temperature: options.temperature,
      promptName: options.promptName,
      promptTask: options.promptTask,
      exerciseId: options.exerciseId,
    });

    if (response) {
      setWords(response);
    } else {
      setWords([]);
    }
  };

  const handleWordChange = (index: number, value: string) => {
    const newWords = [...words];
    newWords[index] = value;
    setWords(newWords);
  };

  const handleSubmitWords = async (timeUsed: number = 0) => {
    const result = await submitExercise({
      exerciseId: id,
      words,
      timer: timeUsed,
    });
    if (result) {
      setScore(result.score);
      setMatrix(result.matrix);
    }
  };

  // Helper functions to render UI sections
  const renderLoadingState = () => (
    <Box
      display='flex'
      justifyContent='center'
      alignItems='center'
      minHeight='50vh'
    >
      <CircularProgress />
    </Box>
  );

  const renderWordListOrForm = () => {
    if (canEditWords) {
      return showWordForm ? (
        <Box>
          <Typography variant='body1' sx={{ mb: 6, textAlign: 'center' }}>
            {t('human_bot_collab_exercise.edit_instructions')}
          </Typography>
          <WordInputForm
            words={words}
            onChange={handleWordChange}
            onSubmit={(e, timeUsed) => {
              e.preventDefault();
              handleSubmitWords(timeUsed || 0);
            }}
          />
        </Box>
      ) : (
        <Box textAlign='center'>
          <WordListDisplay words={words} />
          <Divider sx={{ my: 6, width: '100%' }} />
          <Button
            variant='contained'
            color='primary'
            onClick={() => setShowWordForm(true)}
            sx={{ mt: 2 }}
          >
            {t('human_bot_collab_exercise.proceed_button')}
          </Button>
        </Box>
      );
    }

    return (
      <Box textAlign='center'>
        <WordListDisplay words={words} />
        <Button
          variant='contained'
          color='primary'
          onClick={(e) => handleSubmitWords()}
          sx={{ mt: 2 }}
        >
          {t('human_bot_collab_exercise.submit_button')}
        </Button>
      </Box>
    );
  };

  const renderDynamicOptionsForm = () => (
    <DynamicOptionsForm onSubmit={fetchWords} omitFields={omitFormFields} />
  );

  // Main content rendering logic
  let content;

  if (getWordsLoading || submitExerciseLoading) {
    content = renderLoadingState();
  } else if (matrix && matrix.length > 0 && score !== null) {
    content = <ResultCharts exerciseId={id} />;
  } else if (words.length > 0) {
    content = renderWordListOrForm();
  } else {
    content = renderDynamicOptionsForm();
  }

  return (
    <Box
      sx={{ maxWidth: theme.additions.layout.formMaxWidth, mx: 'auto', p: 3 }}
    >
      {content}
    </Box>
  );
};

export default HumanBotCollabExerciseContent;
