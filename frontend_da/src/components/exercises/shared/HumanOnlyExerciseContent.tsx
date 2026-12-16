import React, { useState } from 'react';

import ExpandLessIcon from '@mui/icons-material/ExpandLess';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import {
  Box,
  CircularProgress,
  Divider,
  List,
  ListItem,
  ListItemText,
  Typography,
  Collapse,
  IconButton,
} from '@mui/material';
import { useTranslation } from 'react-i18next';

import WordInputForm from './WordInputForm';

import ResultCharts from '~/components/exercises/shared/ResultCharts';
import { useSubmitExercise } from '~/hooks/useSubmitExercise';
import { ExerciseProps } from '~/interfaces/ExerciseInterfaces';

interface HumanOnlyExerciseContentProps extends ExerciseProps {
  id: string;
}

const HumanOnlyExerciseContent: React.FC<HumanOnlyExerciseContentProps> = ({
  id,
}) => {
  const [words, setWords] = useState<string[]>([]);

  const [loading, setLoading] = useState(false);
  const [score, setScore] = useState<number | null>(null);
  const [matrix, setMatrix] = useState<[number, number, number][]>([]);
  const { submitExercise } = useSubmitExercise();
  const { t } = useTranslation();
  const [open, setOpen] = useState(true);

  const handleChange = (index: number, value: string) => {
    const newWords = [...words];
    newWords[index] = value;
    setWords(newWords);
  };

  const handleSubmit = async (e: React.FormEvent, timer?: number) => {
    e.preventDefault();
    setLoading(true);

    const result = await submitExercise({
      exerciseId: id,
      words,
      timer: timer ?? 0,
    });
    if (result) {
      setScore(result.score);
      setMatrix(result.matrix);
    }
    setLoading(false);
  };

  // Instructions for the exercise
  const exerciseInstructions = [
    t('human_only_excercise.instruction_1'),
    t('human_only_excercise.instruction_2'),
    t('human_only_excercise.instruction_3'),
    t('human_only_excercise.instruction_4'),
    t('human_only_excercise.instruction_5'),
  ];

  let content;
  if (loading) {
    content = (
      <Box
        display='flex'
        justifyContent='center'
        alignItems='center'
        minHeight='50vh'
      >
        <CircularProgress />
      </Box>
    );
  } else if (matrix && matrix.length > 0) {
    content = <ResultCharts exerciseId={id} />;
  } else {
    content = (
      <WordInputForm
        words={words}
        onChange={handleChange}
        onSubmit={handleSubmit}
      />
    );
  }

  return (
    <Box sx={{ py: 4 }}>
      {score === null && !loading && (
        <>
          <Box display='flex' alignItems='center' sx={{ mb: 2 }}>
            <Typography
              variant='h6'
              gutterBottom
              sx={{
                color: 'text.primary',
                fontWeight: 'bold',
                textAlign: 'left',
              }}
            >
              {t('human_only_excercise.subheading_instruction')}
            </Typography>
          </Box>
          <Collapse in={open} timeout='auto' unmountOnExit>
            <List
              sx={{
                listStyleType: 'decimal',
                pl: 4,
                mb: 6, // Add spacing below the list
                color: 'text.primary',
              }}
            >
              {exerciseInstructions.map((instruction, index) => (
                <ListItem key={index} sx={{ display: 'list-item' }}>
                  <ListItemText
                    primary={instruction}
                    sx={{ color: 'text.primary' }}
                  />
                </ListItem>
              ))}
            </List>
          </Collapse>
          <Box display='flex' justifyContent='center' sx={{ mb: 4 }}>
            <IconButton onClick={() => setOpen(!open)}>
              {open ? <ExpandLessIcon /> : <ExpandMoreIcon />}
            </IconButton>
          </Box>
          <Divider sx={{ my: 6 }} />
        </>
      )}
      {content}
    </Box>
  );
};

export default HumanOnlyExerciseContent;
